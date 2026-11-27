const Captain = require('../models/captain.model');
const Ride = require('../models/ride.model');
const BlacklistToken = require('../models/blacklistToken.model');
const HttpError = require('../utils/httpError');
const config = require('../config');
const { isValidCoord } = require('../utils/geo');

exports.register = async (req, res) => {
  const { firstname, lastname = '', email, phone = '', password, vehicle } = req.body;
  if (await Captain.exists({ email })) throw new HttpError(409, 'An account with this email already exists');

  const captain = await Captain.create({
    fullname: { firstname, lastname },
    email,
    phone,
    password: await Captain.hashPassword(password),
    vehicle: {
      color: vehicle.color,
      plate: vehicle.plate,
      model: vehicle.model || '',
      capacity: vehicle.capacity,
      vehicleType: vehicle.vehicleType,
    },
  });
 
  res.status(201).json({ token: captain.generateAuthToken(), captain });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const captain = await Captain.findOne({ email }).select('+password');
  if (!captain || !(await captain.comparePassword(password))) {
    throw new HttpError(401, 'Invalid email or password');
  }
  res.json({ token: captain.generateAuthToken(), captain: await Captain.findById(captain._id) });
};

exports.profile = async (req, res) => {
  res.json({ captain: req.captain });
};

exports.setStatus = async (req, res) => {
  const { online, lat, lng } = req.body;
  const set = {};
  const hasCoords = isValidCoord(lat, lng);

  if (online) {
    if (!hasCoords && !req.captain.location) throw new HttpError(400, 'We need your location to go online');
    set.isOnline = true;
  } else {
    if (req.captain.currentRide) throw new HttpError(409, 'Finish your current ride before going offline');
    set.isOnline = false;
  }
  if (hasCoords) {
    set.location = { type: 'Point', coordinates: [lng, lat] };
    set.locationUpdatedAt = new Date();
  }
  const captain = await Captain.findByIdAndUpdate(req.captain._id, { $set: set }, { returnDocument: 'after' });
  res.json({ captain });
};

exports.earnings = async (req, res) => {
  const tz = config.timezone;
  const since = new Date(Date.now() - 8 * 24 * 3600 * 1000);
  const rows = await Ride.aggregate([
    { $match: { captain: req.captain._id, status: 'completed', completedAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt', timezone: tz } },
        earnings: { $sum: { $add: ['$captainEarning', { $ifNull: ['$tip', 0] }] } },
        trips: { $sum: 1 },
      },
    },
  ]);
  const byDay = new Map(rows.map((r) => [r._id, r]));

  const series = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 3600 * 1000);
    const key = d.toLocaleDateString('en-CA', { timeZone: tz });
    const row = byDay.get(key);
    series.push({
      date: key,
      label: d.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short' }),
      earnings: row ? row.earnings : 0,
      trips: row ? row.trips : 0,
    });
  }
  const today = series[series.length - 1];
  res.json({
    today: { earnings: today.earnings, trips: today.trips },
    week: { earnings: series.reduce((s, d) => s + d.earnings, 0), trips: series.reduce((s, d) => s + d.trips, 0) },
    total: { earnings: req.captain.totalEarnings, trips: req.captain.ridesCompleted },
    rating: req.captain.ratingCount ? Math.round((req.captain.ratingSum / req.captain.ratingCount) * 10) / 10 : null,
    series,
  });
};

/** Demand heat-zones: where riders requested rides in the last 30 minutes (~1 km grid) */
exports.demand = async (req, res) => {
  const since = new Date(Date.now() - 30 * 60 * 1000);
  const cell = 0.01;
  const rows = await Ride.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { la: { $floor: { $divide: ['$pickup.lat', cell] } }, ln: { $floor: { $divide: ['$pickup.lng', cell] } } },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
    { $limit: 25 },
  ]);
  const zones = rows.map((r) => ({ lat: (r._id.la + 0.5) * cell, lng: (r._id.ln + 0.5) * cell, count: r.count }));
  res.json({ zones });
};

exports.logout = async (req, res) => {
  await BlacklistToken.updateOne({ token: req.auth.token }, { $setOnInsert: { createdAt: new Date() } }, { upsert: true });
  await Captain.updateOne({ _id: req.captain._id, currentRide: null }, { $set: { isOnline: false } });
  res.json({ message: 'Logged out' });
};
