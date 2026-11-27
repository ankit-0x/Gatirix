const test = require('node:test');
const assert = require('node:assert/strict');
const { haversine, isValidCoord, makePath, pointAt, downsample } = require('../utils/geo');

test('haversine: Delhi to Gurugram is roughly 25 km', () => {
  const d = haversine({ lat: 28.6139, lng: 77.209 }, { lat: 28.4595, lng: 77.0266 });
  assert.ok(d > 22000 && d < 28000, `got ${d}`);
});

test('isValidCoord rejects bad input', () => {
  assert.equal(isValidCoord(28.6, 77.2), true);
  assert.equal(isValidCoord('28.6', 77.2), false);
  assert.equal(isValidCoord(91, 0), false);
  assert.equal(isValidCoord(NaN, 0), false);
});

test('pointAt walks along a path and finishes at the end', () => {
  const path = makePath([[0, 0], [0, 0.01], [0.01, 0.01]]);
  assert.equal(pointAt(path, 0).done, false);
  assert.equal(pointAt(path, path.total + 10).done, true);
  const mid = pointAt(path, path.total / 4);
  assert.ok(mid.lng > 0 && mid.lng < 0.01);
});

test('downsample keeps first and last points', () => {
  const pts = Array.from({ length: 1000 }, (_, i) => [i, i]);
  const out = downsample(pts, 50);
  assert.equal(out.length, 50);
  assert.deepEqual(out[0], pts[0]);
  assert.deepEqual(out[49], pts[999]);
});
