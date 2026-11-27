const Ride = require('./models/ride.model');
const config = require('./config');
const log = require('./utils/logger');
const rideService = require('./services/ride.service');

let timer = null;

async function expireStaleRides() {
  const cutoff = new Date(Date.now() - config.searchTimeoutMs);
  const stale = await Ride.find({ status: 'searching', searchStartedAt: { $lt: cutoff } }).select('_id');
  for (const { _id } of stale) {
    try {
      await rideService.expireRide(_id);
    } catch (err) {
      log.error('[jobs] expire failed:', err.message);
    }
  }
}

function startJobs() {
  if (timer) return;
  timer = setInterval(() => {
    expireStaleRides().catch((err) => log.error('[jobs] sweep failed:', err.message));
  }, 20000);
  timer.unref();
}

function stopJobs() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { startJobs, stopJobs, expireStaleRides };
