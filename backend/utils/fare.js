// Pure fare + surge logic (no DB) - unit tested in tests/fare.test.js
const { VEHICLES, PROMOS, BOOKING_FEE, TAX_RATE, PLATFORM_COMMISSION, BASELINE_CO2_PER_KM } = require('../config/constants');

/**
 * Upfront fare with a transparent breakdown. Every component is rounded to a whole
 * rupee and `total` is the exact sum of the lines, so receipts always add up.
 */
function computeFare({ vehicleType, distanceM, durationS, surgeMultiplier = 1, promo = null }) {
  const v = VEHICLES[vehicleType];
  if (!v) throw new Error(`Unknown vehicle type: ${vehicleType}`);

  const km = Math.max(0, distanceM) / 1000;
  const min = Math.max(0, durationS) / 60;

  const base = v.baseFare;
  const distance = Math.round(km * v.perKm);
  const time = Math.round(min * v.perMin);
  const raw = base + distance + time;
  const minFareTopUp = Math.max(0, v.minFare - raw);
  const subtotal = raw + minFareTopUp;

  const surgeAmount = Math.round(subtotal * (Math.max(1, surgeMultiplier) - 1));
  const basis = subtotal + surgeAmount;
  const bookingFee = BOOKING_FEE;
  const tax = Math.round(basis * TAX_RATE);

  let discount = 0;
  if (promo) {
    discount = Math.min(promo.maxDiscount, Math.round((basis * promo.percent) / 100), basis);
  }

  const total = basis + bookingFee + tax - discount;
  return { base, distance, time, minFareTopUp, surgeMultiplier: Math.max(1, surgeMultiplier), surgeAmount, bookingFee, tax, discount, total };
}

function isPeakHour(hour) {
  return (hour >= 8 && hour < 11) || (hour >= 17 && hour < 21);
}

/**
 * Demand based surge. ratio = open requests / free captains (both +1 to avoid /0).
 * Capped at 2x and always explained to the rider.
 */
function computeSurge({ requests = 0, captains = 0, hour = 12 }) {
  const ratio = (requests + 1) / (captains + 1);
  let m = 1;
  const reasons = [];
  if (ratio > 1.5) {
    m += Math.min(0.8, (ratio - 1.5) * 0.3);
    reasons.push('High demand nearby');
  }
  if (isPeakHour(hour)) {
    m += 0.1;
    reasons.push('Peak hours');
  }
  m = Math.round(Math.min(m, 2) * 10) / 10;
  return { multiplier: m, reason: reasons.length ? reasons.join(' · ') : null };
}

function resolvePromo(code, { ridesCompleted = 0 } = {}) {
  if (!code) return { promo: null };
  const promo = PROMOS[String(code).trim().toUpperCase()];
  if (!promo) return { promo: null, error: 'Invalid promo code' };
  if (promo.firstRideOnly && ridesCompleted > 0) {
    return { promo: null, error: 'This code is only valid on your first ride' };
  }
  return { promo };
}

function captainEarning(fare) {
  const commission = Math.round(fare * PLATFORM_COMMISSION);
  return { commission, earning: fare - commission };
}

function co2ForTrip(vehicleType, distanceM) {
  const v = VEHICLES[vehicleType];
  const km = Math.max(0, distanceM) / 1000;
  const emitted = Math.round(km * (v ? v.co2PerKm : 0));
  const baseline = Math.round(km * BASELINE_CO2_PER_KM);
  return { emitted, saved: Math.max(0, baseline - emitted) };
}

module.exports = { computeFare, computeSurge, isPeakHour, resolvePromo, captainEarning, co2ForTrip };
