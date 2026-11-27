const rideService = require('../services/ride.service');
const fareService = require('../services/fare.service');
const HttpError = require('../utils/httpError');

const place = (p) => ({ address: String(p.address).trim().slice(0, 300), lat: Number(p.lat), lng: Number(p.lng) });
const actorOf = (req) => ({ id: req.auth.id, role: req.auth.role });

exports.quote = async (req, res) => {
  const { pickup, destination, promoCode } = req.body;
  res.json(await fareService.quote({ user: req.user, pickup: place(pickup), destination: place(destination), promoCode }));
};

exports.create = async (req, res) => {
  const { pickup, destination, vehicleType, paymentMethod, promoCode, preferences } = req.body;
  const ride = await rideService.createRide({
    user: req.user,
    pickup: place(pickup),
    destination: place(destination),
    vehicleType,
    paymentMethod,
    promoCode,
    preferences,
  });
  res.status(201).json({ ride });
};

exports.active = async (req, res) => {
  res.json({ ride: await rideService.findActive(actorOf(req)) });
};

exports.history = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 10));
  res.json(await rideService.history(actorOf(req), { page, limit }));
};

exports.get = async (req, res) => {
  res.json({ ride: await rideService.getForActor(req.params.id, actorOf(req)) });
};

exports.cancel = async (req, res) => {
  res.json(await rideService.cancelRide(req.params.id, actorOf(req), req.body.reason));
};

exports.rate = async (req, res) => {
  const { stars, comment, tip } = req.body;
  res.json(await rideService.rateRide(req.params.id, actorOf(req), { stars, comment, tip }));
};

exports.sos = async (req, res) => {
  res.json(await rideService.triggerSos(req.params.id, actorOf(req), { lat: req.body.lat, lng: req.body.lng }));
};

exports.messages = async (req, res) => {
  res.json({ messages: await rideService.messages(req.params.id, actorOf(req)) });
};

// ---- captain ----
exports.offers = async (req, res) => {
  res.json({ offers: await rideService.offersFor(req.captain) });
};

exports.accept = async (req, res) => {
  if (!req.captain.isOnline) throw new HttpError(409, 'Go online to accept rides');
  await rideService.acceptRide(req.params.id, req.captain);
  res.json({ ride: await rideService.getForActor(req.params.id, actorOf(req)) });
};

exports.arrived = async (req, res) => {
  await rideService.markArrived(req.params.id, req.captain._id);
  res.json({ ride: await rideService.getForActor(req.params.id, actorOf(req)) });
};

exports.start = async (req, res) => {
  await rideService.startRide(req.params.id, req.captain._id, req.body.otp);
  res.json({ ride: await rideService.getForActor(req.params.id, actorOf(req)) });
};

exports.complete = async (req, res) => {
  await rideService.completeRide(req.params.id, req.captain._id);
  res.json({ ride: await rideService.getForActor(req.params.id, actorOf(req)) });
};

exports.skip = async (req, res) => {
  await rideService.skipOffer(req.params.id, req.captain._id);
  res.json({ ok: true });
};

exports.publicTrack = async (req, res) => {
  res.json({ trip: await rideService.publicTrack(req.params.token) });
};
