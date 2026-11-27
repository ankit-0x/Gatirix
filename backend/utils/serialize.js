const { ACTIVE_STATUSES } = require('../config/constants');

const plain = (d) => (d && typeof d.toObject === 'function' ? d.toObject() : d);
const ratingOf = (o) => (o && o.ratingCount ? Math.round((o.ratingSum / o.ratingCount) * 10) / 10 : null);
const idOf = (v) => (v && v._id ? String(v._id) : v ? String(v) : null);

function locationOf(loc) {
  if (loc && Array.isArray(loc.coordinates) && loc.coordinates.length === 2) {
    return { lat: loc.coordinates[1], lng: loc.coordinates[0] };
  }
  return null;
}

/** Safe public view of a rider */
function briefUser(u) {
  const o = plain(u);
  if (!o || !o.fullname) return o ? { _id: idOf(o) } : null;
  return { _id: idOf(o), fullname: o.fullname, phone: o.phone || '', rating: ratingOf(o), ratingCount: o.ratingCount || 0 };
}

/** Safe public view of a captain */
function briefCaptain(c) {
  const o = plain(c);
  if (!o || !o.fullname) return o ? { _id: idOf(o) } : null;
  return {
    _id: idOf(o),
    fullname: o.fullname,
    phone: o.phone || '',
    vehicle: o.vehicle,
    rating: ratingOf(o),
    ratingCount: o.ratingCount || 0,
    location: locationOf(o.location),
    heading: o.heading || 0,
  };
}

/** Ride as seen by `role` ('user' | 'captain'). OTP only ever reaches the rider. */
function serializeRide(ride, role) {
  const o = plain(ride);
  const out = {
    _id: idOf(o),
    status: o.status,
    pickup: o.pickup,
    destination: o.destination,
    vehicleType: o.vehicleType,
    preferences: o.preferences || [],
    distance: o.distance,
    duration: o.duration,
    fare: o.fare,
    fareBreakdown: o.fareBreakdown,
    promoCode: o.promoCode || '',
    discount: o.discount || 0,
    surgeMultiplier: o.surgeMultiplier || 1,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    tip: o.tip || 0,
    co2Grams: o.co2Grams || 0,
    co2SavedGrams: o.co2SavedGrams || 0,
    createdAt: o.createdAt,
    acceptedAt: o.acceptedAt,
    arrivedAt: o.arrivedAt,
    startedAt: o.startedAt,
    completedAt: o.completedAt,
    cancelledAt: o.cancelledAt,
    cancelledBy: o.cancelledBy,
    cancelReason: o.cancelReason,
    cancellationFee: o.cancellationFee || 0,
    user: briefUser(o.user),
    captain: briefCaptain(o.captain),
    ratingByUser: o.ratingByUser || null,
    ratingByCaptain: o.ratingByCaptain || null,
    sosCount: (o.sos || []).length,
  };

  if (role === 'user') {
    if (o.otp && ['accepted', 'arrived'].includes(o.status)) out.otp = o.otp;
    out.shareToken = o.shareToken;
  }
  if (role === 'captain') {
    out.earning = o.captainEarning || 0;
    if (out.user) out.user.phone = out.user.phone || '';
  }
  if (o.route && ACTIVE_STATUSES.includes(o.status)) out.route = o.route;
  return out;
}

/** What a captain sees in a ride offer (no OTP, no private data) */
function serializeOffer(ride, pickupDistanceM, captainEarningEstimate) {
  const o = plain(ride);
  return {
    _id: idOf(o),
    pickup: o.pickup,
    destination: o.destination,
    vehicleType: o.vehicleType,
    preferences: o.preferences || [],
    distance: o.distance,
    duration: o.duration,
    fare: o.fare,
    earning: captainEarningEstimate,
    paymentMethod: o.paymentMethod,
    pickupDistance: pickupDistanceM,
    rider: o.user && o.user.fullname ? { fullname: o.user.fullname, rating: ratingOf(o.user) } : null,
    createdAt: o.createdAt,
  };
}

/** Minimal, anonymous view for the public "share my trip" link */
function serializeTrack(ride) {
  const o = plain(ride);
  const c = o.captain && o.captain.fullname ? o.captain : null;
  return {
    status: o.status,
    pickup: o.pickup,
    destination: o.destination,
    vehicleType: o.vehicleType,
    riderFirstName: o.user && o.user.fullname ? o.user.fullname.firstname : 'A rider',
    startedAt: o.startedAt,
    completedAt: o.completedAt,
    captain: c
      ? {
          firstName: c.fullname.firstname,
          vehicle: c.vehicle,
          rating: ratingOf(c),
          location: locationOf(c.location),
          heading: c.heading || 0,
        }
      : null,
    route: o.route || null,
  };
}

module.exports = { briefUser, briefCaptain, serializeRide, serializeOffer, serializeTrack, locationOf, ratingOf, idOf };
