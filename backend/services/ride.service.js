const crypto = require('crypto');
const Ride = require('../models/ride.model');
const Captain = require('../models/captain.model');
const User = require('../models/user.model');
const config = require('../config');
const log = require('../utils/logger');
const { VEHICLES, ACTIVE_STATUSES, CANCELLATION_FEE, CANCELLATION_GRACE_SECONDS, MAX_TIP } = require('../config/constants');
const HttpError = require('../utils/httpError');
const { haversine } = require('../utils/geo');
const { captainEarning, co2ForTrip } = require('../utils/fare');
const { serializeRide, serializeOffer, serializeTrack, idOf } = require('../utils/serialize');
const realtime = require('./realtime');
const fareService = require('./fare.service');
const wallet = require('./wallet.service');

const POP_USER = 'fullname phone ratingSum ratingCount';
const POP_CAPTAIN = 'fullname phone vehicle ratingSum ratingCount location heading';

const genOtp = () => String(crypto.randomInt(1000, 10000));

function loadRide(id, { secrets = true } = {}) {
  let q = Ride.findById(id).populate('user', POP_USER).populate('captain', POP_CAPTAIN);
  if (secrets) q = q.select('+otp +route');
  return q;
}

/** Send the latest ride state to everyone involved (rider, captain, shared-link viewers) */
async function pushRideUpdate(rideId, extra = {}) {
  const ride = await loadRide(rideId);
  if (!ride) return null;
  const userId = idOf(ride.user);
  const captainId = idOf(ride.captain);
  realtime.toUser(userId, 'ride:update', { ...serializeRide(ride, 'user'), ...(extra.user || {}) });
  if (captainId) {
    realtime.toCaptain(captainId, 'ride:update', { ...serializeRide(ride, 'captain'), ...(extra.captain || {}) });
  }
  realtime.toTrack(ride.shareToken, 'track:update', serializeTrack(ride));
  return ride;
}

// ------------------------------------------------------------------ dispatch
async function dispatchRide(rideId) {
  const ride = await loadRide(rideId, { secrets: false });
  if (!ride || ride.status !== 'searching') return 0;

  const [lng, lat] = ride.pickupGeo.coordinates;
  const candidates = await Captain.find({
    isOnline: true,
    currentRide: null,
    'vehicle.vehicleType': ride.vehicleType,
    _id: { $nin: [...ride.rejectedBy] },
    location: {
      $nearSphere: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: config.dispatchRadiusKm * 1000 },
    },
  })
    .select('_id location')
    .limit(15);

  const { earning } = captainEarning(ride.fare);
  for (const c of candidates) {
    const dist = haversine({ lat, lng }, { lat: c.location.coordinates[1], lng: c.location.coordinates[0] });
    realtime.toCaptain(c._id, 'ride:offer', serializeOffer(ride, Math.round(dist), earning));
  }
  if (candidates.length) {
    await Ride.updateOne({ _id: ride._id }, { $addToSet: { offeredTo: { $each: candidates.map((c) => c._id) } } });
  }
  return candidates.length;
}

function withdrawOffers(ride, exceptCaptainId) {
  const ids = (ride.offeredTo || []).map(String);
  ids.forEach((id) => {
    if (!exceptCaptainId || id !== String(exceptCaptainId)) {
      realtime.toCaptain(id, 'ride:offer-withdrawn', { rideId: String(ride._id) });
    }
  });
}

// ------------------------------------------------------------------ rider actions
async function createRide({ user, pickup, destination, vehicleType, paymentMethod = 'cash', promoCode = '', preferences = [] }) {
  if (!VEHICLES[vehicleType]) throw new HttpError(400, 'Invalid vehicle type');
  if (await Ride.exists({ user: user._id, status: { $in: ACTIVE_STATUSES } })) {
    throw new HttpError(409, 'You already have a ride in progress');
  }
  if (haversine(pickup, destination) < 150) {
    throw new HttpError(400, 'Pickup and destination are too close together');
  }

  const q = await fareService.quote({ user, pickup, destination, promoCode });
  if (q.promoError) throw new HttpError(400, q.promoError);

  const fare = q.fares[vehicleType];
  if (paymentMethod === 'wallet' && user.walletBalance < fare.total) {
    throw new HttpError(402, `Insufficient wallet balance (need ₹${fare.total}). Add money or pay with cash.`);
  }

  const ride = await Ride.create({
    user: user._id,
    pickup,
    destination,
    pickupGeo: { type: 'Point', coordinates: [pickup.lng, pickup.lat] },
    vehicleType,
    preferences: [...new Set(preferences)],
    distance: q.distance.value,
    duration: q.duration.value,
    route: q.route,
    fare: fare.total,
    fareBreakdown: fare.breakdown,
    promoCode: q.promo ? q.promo.code : '',
    discount: fare.breakdown.discount,
    surgeMultiplier: q.surge.multiplier,
    paymentMethod,
    otp: genOtp(),
    shareToken: crypto.randomBytes(12).toString('hex'),
  });

  await dispatchRide(ride._id);

  const full = await loadRide(ride._id);
  return serializeRide(full, 'user');
}

async function cancelByUser(ride, reason) {
  if (!['searching', 'accepted', 'arrived'].includes(ride.status)) {
    throw new HttpError(409, ride.status === 'ongoing' ? 'The ride has already started and cannot be cancelled' : 'This ride is already finished');
  }
  const hadCaptain = !!ride.captain;
  let fee = 0;
  if (hadCaptain && ride.acceptedAt && (Date.now() - ride.acceptedAt.getTime()) / 1000 > CANCELLATION_GRACE_SECONDS) {
    fee = CANCELLATION_FEE;
  }

  const updated = await Ride.findOneAndUpdate(
    { _id: ride._id, status: { $in: ['searching', 'accepted', 'arrived'] } },
    { $set: { status: 'cancelled', cancelledBy: 'user', cancelReason: reason || 'Cancelled by rider', cancelledAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!updated) throw new HttpError(409, 'The ride state changed. Please refresh.');

  if (fee) {
    const charged = await wallet.debitUpTo(ride.user, fee, 'Cancellation fee', { ride: ride._id });
    if (charged) await Ride.updateOne({ _id: ride._id }, { $set: { cancellationFee: charged } });
  }

  withdrawOffers(updated);
  if (hadCaptain) await releaseCaptain(ride.captain, ride._id);
  return pushRideUpdate(ride._id, { captain: { notice: 'The rider cancelled this ride.' } });
}

async function cancelByCaptain(ride, captainId, reason) {
  if (!ride.captain || String(ride.captain) !== String(captainId)) throw new HttpError(403, 'This is not your ride');
  if (!['accepted', 'arrived'].includes(ride.status)) throw new HttpError(409, 'You can only cancel before the trip starts');

  const reset = await Ride.findOneAndUpdate(
    { _id: ride._id, captain: captainId, status: { $in: ['accepted', 'arrived'] } },
    {
      $set: { status: 'searching', searchStartedAt: new Date(), otpAttempts: 0 },
      $unset: { captain: 1, acceptedAt: 1, arrivedAt: 1 },
      $addToSet: { rejectedBy: captainId },
    },
    { returnDocument: 'after' },
  );
  if (!reset) throw new HttpError(409, 'The ride state changed. Please refresh.');


  await releaseCaptain(captainId, ride._id);
  realtime.toCaptain(captainId, 'ride:released', { rideId: String(ride._id), reason: reason || '' });
  await pushRideUpdate(ride._id, { user: { notice: 'Your captain cancelled. We are finding you another one…' } });
  await dispatchRide(ride._id);

  return reset;
}

async function cancelRide(rideId, actor, reason) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new HttpError(404, 'Ride not found');
  if (actor.role === 'user') {
    if (String(ride.user) !== String(actor.id)) throw new HttpError(403, 'This is not your ride');
    await cancelByUser(ride, reason);
  } else {
    await cancelByCaptain(ride, actor.id, reason);
  }
  return { ok: true };
}

async function releaseCaptain(captainId, rideId) {
  await Captain.updateOne({ _id: captainId, currentRide: rideId }, { $set: { currentRide: null } });
  realtime.clearCaptainCtx(captainId);
}

// ------------------------------------------------------------------ captain actions
async function acceptRide(rideId, captain) {
  // 1) lock the captain so they can only hold one ride
  const locked = await Captain.findOneAndUpdate({ _id: captain._id, currentRide: null }, { $set: { currentRide: rideId } }, { returnDocument: 'after' });
  if (!locked) throw new HttpError(409, 'Finish your current ride before accepting another');

  // 2) claim the ride atomically - exactly one captain can win
  const claimed = await Ride.findOneAndUpdate(
    { _id: rideId, status: 'searching', vehicleType: captain.vehicle.vehicleType, rejectedBy: { $ne: captain._id } },
    { $set: { status: 'accepted', captain: captain._id, acceptedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!claimed) {
    await Captain.updateOne({ _id: captain._id, currentRide: rideId }, { $set: { currentRide: null } });
    throw new HttpError(409, 'This ride is no longer available');
  }

  realtime.setCaptainCtx(captain._id, { rideId: claimed._id, userId: claimed.user, shareToken: claimed.shareToken });
  withdrawOffers(claimed, captain._id);
  return pushRideUpdate(claimed._id);
}

async function markArrived(rideId, captainId) {
  const ride = await Ride.findOneAndUpdate(
    { _id: rideId, captain: captainId, status: 'accepted' },
    { $set: { status: 'arrived', arrivedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!ride) throw new HttpError(409, 'You can only mark arrival after accepting the ride');
  return pushRideUpdate(rideId, { user: { notice: 'Your captain has arrived. Share the OTP to start.' } });
}

async function startRide(rideId, captainId, otp) {
  const ride = await Ride.findOne({ _id: rideId, captain: captainId }).select('+otp');
  if (!ride) throw new HttpError(404, 'Ride not found');
  if (!['accepted', 'arrived'].includes(ride.status)) throw new HttpError(409, 'This ride cannot be started right now');
  if (ride.otpAttempts >= 5) throw new HttpError(429, 'Too many wrong OTP attempts. Ask the rider to cancel and rebook.');
  if (ride.otp !== String(otp)) {
    await Ride.updateOne({ _id: rideId }, { $inc: { otpAttempts: 1 } });
    throw new HttpError(400, 'Incorrect OTP. Ask the rider for the 4-digit code.');
  }
  const started = await Ride.findOneAndUpdate(
    { _id: rideId, captain: captainId, status: { $in: ['accepted', 'arrived'] } },
    { $set: { status: 'ongoing', startedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!started) throw new HttpError(409, 'The ride state changed. Please refresh.');
  return pushRideUpdate(rideId);
}

async function completeRide(rideId, captainId) {
  // 1) Pre-check + pre-compute (no side-effects yet)
  const pre = await Ride.findOne({ _id: rideId, captain: captainId, status: 'ongoing' });
  if (!pre) throw new HttpError(409, 'This ride is not in progress');

  let paymentMethod = pre.paymentMethod;
  let debited = false;
  if (paymentMethod === 'wallet') {
    const paid = await wallet.debitExact(pre.user, pre.fare, 'Ride payment', { ride: pre._id });
    if (paid) debited = true;
    else paymentMethod = 'cash'; // balance dropped meanwhile -> collect cash
  }
  const { earning } = captainEarning(pre.fare);
  const co2 = co2ForTrip(pre.vehicleType, pre.distance);

  // 2) One atomic transition: status + payment + earnings in the same write
  const ride = await Ride.findOneAndUpdate(
    { _id: rideId, captain: captainId, status: 'ongoing' },
    {
      $set: {
        status: 'completed',
        completedAt: new Date(),
        paymentMethod,
        paymentStatus: 'paid',
        captainEarning: earning,
        co2Grams: co2.emitted,
        co2SavedGrams: co2.saved,
      },
    },
    { returnDocument: 'after' },
  );

  // 3) Lost the race (e.g. captain double-tapped) -> refund the wallet charge
  if (!ride) {
    if (debited) {
      await wallet.credit(pre.user, pre.fare, 'Refund: ride already settled', { ride: pre._id }).catch(() => {});
    }
    throw new HttpError(409, 'This ride is not in progress');
  }

  await Captain.updateOne(
    { _id: captainId },
    { $inc: { totalEarnings: earning, ridesCompleted: 1 }, $set: { currentRide: null } },
  );
  await User.updateOne({ _id: ride.user }, { $inc: { ridesCompleted: 1, co2Grams: co2.emitted } });
  realtime.clearCaptainCtx(captainId);

  return pushRideUpdate(rideId);
}

// ------------------------------------------------------------------ ratings, SOS
async function rateRide(rideId, actor, { stars, comment = '', tip = 0 }) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new HttpError(404, 'Ride not found');
  if (ride.status !== 'completed') throw new HttpError(409, 'You can rate a ride after it is completed');

  let tipApplied = 0;
  let tipSkipped = false;

  if (actor.role === 'user') {
    if (String(ride.user) !== String(actor.id)) throw new HttpError(403, 'This is not your ride');
    const updated = await Ride.findOneAndUpdate(
      { _id: rideId, 'ratingByUser.stars': { $exists: false } },
      { $set: { ratingByUser: { stars, comment } } },
      { returnDocument: 'after' },
    );
    if (!updated) throw new HttpError(409, 'You already rated this ride');

    await Captain.updateOne({ _id: ride.captain }, { $inc: { ratingSum: stars, ratingCount: 1 } });

    const safeTip = Math.max(0, Math.min(MAX_TIP, Math.floor(tip || 0)));
    if (safeTip > 0) {
      if (ride.paymentMethod === 'wallet') {
        const paid = await wallet.debitExact(ride.user, safeTip, 'Tip for captain', { ride: ride._id });
        if (paid) tipApplied = safeTip;
        else tipSkipped = true;
      } else {
        tipApplied = safeTip; // cash tip handed over in person
      }
      if (tipApplied) {
        await Ride.updateOne({ _id: rideId }, { $set: { tip: tipApplied } });
        await Captain.updateOne({ _id: ride.captain }, { $inc: { totalEarnings: tipApplied } });
      }
    }
  } else {
    if (!ride.captain || String(ride.captain) !== String(actor.id)) throw new HttpError(403, 'This is not your ride');
    const updated = await Ride.findOneAndUpdate(
      { _id: rideId, 'ratingByCaptain.stars': { $exists: false } },
      { $set: { ratingByCaptain: { stars, comment } } },
      { returnDocument: 'after' },
    );
    if (!updated) throw new HttpError(409, 'You already rated this rider');
    await User.updateOne({ _id: ride.user }, { $inc: { ratingSum: stars, ratingCount: 1 } });
  }

  await pushRideUpdate(rideId);
  return { ok: true, tip: tipApplied, tipSkipped };
}

async function triggerSos(rideId, actor, { lat, lng }) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new HttpError(404, 'Ride not found');
  const isUser = actor.role === 'user' && String(ride.user) === String(actor.id);
  const isCaptain = actor.role === 'captain' && ride.captain && String(ride.captain) === String(actor.id);
  if (!isUser && !isCaptain) throw new HttpError(403, 'This is not your ride');
  if (!['accepted', 'arrived', 'ongoing'].includes(ride.status)) throw new HttpError(409, 'SOS is available during an active ride');

  await Ride.updateOne({ _id: rideId }, { $push: { sos: { by: actor.role, lat, lng } } });
  log.warn(`[SOS] ride=${rideId} raised by ${actor.role} at ${lat},${lng}`);
  // Production hook: notify emergency contacts / ops (SMS, WhatsApp, PagerDuty ...)
  await pushRideUpdate(rideId, {
    user: actor.role === 'captain' ? { notice: 'Your captain raised a safety alert.' } : {},
    captain: actor.role === 'user' ? { notice: 'The rider raised a safety alert.' } : {},
  });
  return { ok: true };
}

// ------------------------------------------------------------------ queries
async function findActive(actor) {
  const filter =
    actor.role === 'user'
      ? { user: actor.id, status: { $in: ACTIVE_STATUSES } }
      : { captain: actor.id, status: { $in: ['accepted', 'arrived', 'ongoing'] } };
  const found = await Ride.findOne(filter).sort({ createdAt: -1 }).select('_id');
  if (!found) return null;
  const ride = await loadRide(found._id);
  return serializeRide(ride, actor.role);
}

async function getForActor(rideId, actor) {
  const ride = await loadRide(rideId);
  if (!ride) throw new HttpError(404, 'Ride not found');
  const owns = actor.role === 'user' ? idOf(ride.user) === String(actor.id) : idOf(ride.captain) === String(actor.id);
  if (!owns) throw new HttpError(403, 'This is not your ride');
  return serializeRide(ride, actor.role);
}

async function history(actor, { page = 1, limit = 10 }) {
  const filter =
    actor.role === 'user'
      ? { user: actor.id, status: { $in: ['completed', 'cancelled', 'expired'] } }
      : { captain: actor.id, status: 'completed' };
  const [total, rides] = await Promise.all([
    Ride.countDocuments(filter),
    Ride.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('user', POP_USER)
      .populate('captain', POP_CAPTAIN),
  ]);
  return { rides: rides.map((r) => serializeRide(r, actor.role)), page, pages: Math.max(1, Math.ceil(total / limit)), total };
}

async function messages(rideId, actor) {
  const ride = await Ride.findById(rideId).select('+messages user captain');
  if (!ride) throw new HttpError(404, 'Ride not found');
  const owns = actor.role === 'user' ? String(ride.user) === String(actor.id) : String(ride.captain) === String(actor.id);
  if (!owns) throw new HttpError(403, 'This is not your ride');
  return ride.messages;
}

/** Pending requests near an online captain (so a captain who comes online still sees open requests) */
async function offersFor(captain) {
  if (!captain.location || !captain.location.coordinates) return [];
  const [lng, lat] = captain.location.coordinates;
  const since = new Date(Date.now() - config.searchTimeoutMs);
  const rides = await Ride.find({
    status: 'searching',
    vehicleType: captain.vehicle.vehicleType,
    searchStartedAt: { $gte: since },
    rejectedBy: { $ne: captain._id },
    pickupGeo: { $geoWithin: { $centerSphere: [[lng, lat], config.dispatchRadiusKm / 6378.1] } },
  })
    .sort({ searchStartedAt: -1 })
    .limit(5)
    .populate('user', POP_USER);
  return rides.map((r) =>
    serializeOffer(r, Math.round(haversine({ lat, lng }, { lat: r.pickup.lat, lng: r.pickup.lng })), captainEarning(r.fare).earning),
  );
}

/** Captain declines an offer: remember it so the same ride is never offered again */
async function skipOffer(rideId, captainId) {
  await Ride.updateOne({ _id: rideId, status: 'searching' }, { $addToSet: { rejectedBy: captainId } });
}

async function expireRide(rideId) {
  const ride = await Ride.findOneAndUpdate(
    { _id: rideId, status: 'searching' },
    { $set: { status: 'expired', cancelledBy: 'system', cancelReason: 'No captains available nearby', cancelledAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!ride) return null;

  withdrawOffers(ride);
  return pushRideUpdate(rideId, { user: { notice: 'No captains are available right now. Please try again.' } });
}

async function publicTrack(token) {
  const ride = await Ride.findOne({ shareToken: token })
    .select('+route')
    .populate('user', 'fullname')
    .populate('captain', POP_CAPTAIN);
  if (!ride) throw new HttpError(404, 'This trip link is not valid');
  const endedAt = ride.completedAt || ride.cancelledAt;
  if (endedAt && Date.now() - endedAt.getTime() > 6 * 60 * 60 * 1000) {
    throw new HttpError(410, 'This shared trip has ended');
  }
  return serializeTrack(ride);
}

module.exports = {
  loadRide,
  pushRideUpdate,
  dispatchRide,
  createRide,
  cancelRide,
  acceptRide,
  markArrived,
  startRide,
  completeRide,
  rateRide,
  triggerSos,
  findActive,
  getForActor,
  history,
  messages,
  offersFor,
  expireRide,
  skipOffer,
  publicTrack,
};
