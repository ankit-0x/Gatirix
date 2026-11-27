// Pure geo helpers (no dependencies) - unit tested in tests/geo.test.js
const R = 6371000; // earth radius in metres
const toRad = (d) => (d * Math.PI) / 180;
const toDeg = (r) => (r * 180) / Math.PI;

function isValidCoord(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/** Great-circle distance in metres between {lat,lng} points */
function haversine(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing in degrees (0-360) from a to b */
function bearing(a, b) {
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Point `meters` away from p in direction bearingDeg */
function offsetPoint(p, bearingDeg, meters) {
  const d = meters / R;
  const br = toRad(bearingDeg);
  const lat1 = toRad(p.lat);
  const lng1 = toRad(p.lng);
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(br));
  const lng2 =
    lng1 +
    Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return { lat: toDeg(lat2), lng: ((toDeg(lng2) + 540) % 360) - 180 };
}

/** points: [[lat,lng],...] -> path with cumulative distances */
function makePath(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(
      cum[i - 1] +
        haversine({ lat: points[i - 1][0], lng: points[i - 1][1] }, { lat: points[i][0], lng: points[i][1] }),
    );
  }
  return { points, cum, total: cum.length ? cum[cum.length - 1] : 0 };
}

/** Position after travelling `d` metres along the path */
function pointAt(path, d) {
  const { points, cum, total } = path;
  if (!points.length) return null;
  const P = (i) => ({ lat: points[i][0], lng: points[i][1] });
  if (points.length === 1) return { ...P(0), heading: 0, done: true };
  if (d <= 0) return { ...P(0), heading: bearing(P(0), P(1)), done: false };
  if (d >= total) {
    const n = points.length;
    return { ...P(n - 1), heading: bearing(P(n - 2), P(n - 1)), done: true };
  }
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const seg = cum[lo + 1] - cum[lo] || 1;
  const t = (d - cum[lo]) / seg;
  const a = P(lo);
  const b = P(lo + 1);
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + (b.lng - a.lng) * t,
    heading: bearing(a, b),
    done: false,
  };
}

/** Keep at most `max` points (always keeps first and last) */
function downsample(points, max = 300) {
  if (points.length <= max) return points;
  const out = [];
  const step = (points.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(points[Math.round(i * step)]);
  return out;
}

/** Straight line between two points sampled into n+1 points */
function interpolateLine(a, b, n = 20) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([a.lat + (b.lat - a.lat) * t, a.lng + (b.lng - a.lng) * t]);
  }
  return pts;
}

module.exports = {
  isValidCoord,
  haversine,
  bearing,
  offsetPoint,
  makePath,
  pointAt,
  downsample,
  interpolateLine,
};
