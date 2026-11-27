const test = require('node:test');
const assert = require('node:assert/strict');
const { computeFare, computeSurge, resolvePromo, captainEarning, co2ForTrip } = require('../utils/fare');

test('fare total is the exact sum of its lines', () => {
  const f = computeFare({ vehicleType: 'car', distanceM: 8200, durationS: 1500, surgeMultiplier: 1.3 });
  const sum = f.base + f.distance + f.time + f.minFareTopUp + f.surgeAmount + f.bookingFee + f.tax - f.discount;
  assert.equal(f.total, sum);
});

test('minimum fare is enforced on very short trips', () => {
  const f = computeFare({ vehicleType: 'bike', distanceM: 200, durationS: 60 });
  assert.ok(f.base + f.distance + f.time + f.minFareTopUp >= 25);
});

test('promo discount respects its cap', () => {
  const { promo } = resolvePromo('RIDE20', { ridesCompleted: 3 });
  const f = computeFare({ vehicleType: 'xl', distanceM: 40000, durationS: 4000, promo });
  assert.equal(f.discount, promo.maxDiscount);
});

test('first-ride promo is rejected after the first trip', () => {
  assert.match(resolvePromo('FIRST50', { ridesCompleted: 1 }).error, /first ride/i);
  assert.equal(resolvePromo('NOPE').error, 'Invalid promo code');
  assert.equal(resolvePromo('').promo, null);
});

test('surge never exceeds 2x and is explained', () => {
  const s = computeSurge({ requests: 500, captains: 0, hour: 18 });
  assert.ok(s.multiplier > 1.5 && s.multiplier <= 2);
  assert.ok(s.reason);
  assert.equal(computeSurge({ requests: 0, captains: 5, hour: 14 }).multiplier, 1);
});

test('captain keeps 85% of the fare', () => {
  assert.deepEqual(captainEarning(100), { commission: 15, earning: 85 });
});

test('CO2 saved is never negative', () => {
  assert.ok(co2ForTrip('xl', 10000).saved >= 0);
  assert.ok(co2ForTrip('bike', 10000).saved > 0);
});
