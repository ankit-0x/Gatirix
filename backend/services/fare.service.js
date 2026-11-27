const Ride = require('../models/ride.model');
const Captain = require('../models/captain.model');
const config = require('../config');
const log = require('../utils/logger');
const { VEHICLES, VEHICLE_TYPES } = require('../config/constants');
const { computeFare, computeSurge, resolvePromo } = require('../utils/fare');
const { haversine } = require('../utils/geo');
const maps = require('./maps.service');

const EARTH_KM = 6378.1;

function localHour() {
  try {
    const h = parseInt(
      new Intl.DateTimeFormat('en-US', { timeZone: config.timezone, hour: 'numeric', hour12: false }).format(new Date()),
      10,
    );
    return Number.isFinite(h) ? h % 24 : new Date().getHours();
  } catch {
    return new Date().getHours();
  }
}

async function getSurge(lat, lng) {
  const area = { $geoWithin: { $centerSphere: [[lng, lat], 5 / EARTH_KM] } };
  const since = new Date(Date.now() - 10 * 60 * 1000);
  const [requests, captains] = await Promise.all([
    Ride.countDocuments({ status: 'searching', searchStartedAt: { $gte: since }, pickupGeo: area }),
    Captain.countDocuments({ isOnline: true, currentRide: null, location: area }),
  ]);
  return { ...computeSurge({ requests, captains, hour: localHour() }), requests, captains };
}

/** Nearest real, free captain per vehicle type -> ETA in minutes */
async function nearbyEtas(lat, lng) {
  const result = {};
  let nearby = [];
  try {
    nearby = await Captain.find({
      isOnline: true,
      currentRide: null,
      location: { $nearSphere: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: config.dispatchRadiusKm * 1000 } },
    })
      .select('vehicle.vehicleType location')
      .limit(40);
  } catch (err) {
    log.warn('[fare] nearby captains lookup failed:', err.message);
  }
  for (const c of nearby) {
    const type = c.vehicle.vehicleType;
    if (result[type]) continue; // sorted by distance, first hit is nearest
    const dist = haversine({ lat, lng }, { lat: c.location.coordinates[1], lng: c.location.coordinates[0] }) * 1.3;
    result[type] = Math.max(1, Math.round(dist / ((VEHICLES[type].speedKmh * 1000) / 60)));
  }
  return result;
}

/** Full upfront quote for every vehicle type */
async function quote({ user, pickup, destination, promoCode }) {
  const [route, surge, etas] = await Promise.all([
    maps.getRoute(pickup, destination),
    getSurge(pickup.lat, pickup.lng),
    nearbyEtas(pickup.lat, pickup.lng),
  ]);

  const { promo, error: promoError } = resolvePromo(promoCode, { ridesCompleted: user ? user.ridesCompleted : 0 });

  const fares = {};
  VEHICLE_TYPES.forEach((type) => {
    const breakdown = computeFare({
      vehicleType: type,
      distanceM: route.distance.value,
      durationS: route.duration.value,
      surgeMultiplier: surge.multiplier,
      promo,
    });
    const etaMin = etas[type] ?? null;
    const available = etaMin !== null;
    fares[type] = { type, name: VEHICLES[type].name, capacity: VEHICLES[type].capacity, total: breakdown.total, breakdown, etaMin, available };
  });

  return {
    distance: route.distance,
    duration: route.duration,
    route: route.coordinates,
    approx: route.approx,
    surge: { multiplier: surge.multiplier, reason: surge.reason },
    promo: promo ? { code: promo.code, description: promo.description } : null,
    promoError: promoError || null,
    fares,
  };
}

module.exports = { quote, getSurge };
