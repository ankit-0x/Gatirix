const axios = require('axios');
const config = require('../config');
const log = require('../utils/logger');
const { haversine, downsample, interpolateLine, isValidCoord } = require('../utils/geo');
const { formatDistance, formatDuration } = require('../utils/format');

const http = axios.create({
  timeout: 9000,
  headers: { 'User-Agent': 'Gatirix/1.0 (ride-hailing portfolio project)' },
});

// ---- tiny TTL cache (keeps us friendly to free map APIs) ----
const cache = new Map();
function cacheGet(key) {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.exp < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}
function cacheSet(key, value, ttlMs) {
  if (cache.size > 800) {
    const first = cache.keys().next().value;
    cache.delete(first);
  }
  cache.set(key, { value, exp: Date.now() + ttlMs });
}

const uniq = (arr) => {
  const seen = new Set();
  return arr.filter((s) => {
    const k = String(s).trim().toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

function photonLabel(p) {
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  return uniq([p.name, street, p.district || p.locality, p.city || p.county, p.state, p.country]).join(', ');
}

// ---------------- Autocomplete ----------------
async function photonSuggest(q, near) {
  const params = { q, limit: 7, lang: 'en' };
  if (near && isValidCoord(near.lat, near.lng)) {
    params.lat = near.lat;
    params.lon = near.lng;
  }
  const { data } = await http.get('https://photon.komoot.io/api/', { params });
  return (data.features || [])
    .filter((f) => f.geometry && Array.isArray(f.geometry.coordinates))
    .map((f) => ({
      label: photonLabel(f.properties || {}),
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
    }))
    .filter((r) => r.label);
}

async function orsSuggest(q, near) {
  const params = { api_key: config.orsKey, text: q, size: 7 };
  if (near && isValidCoord(near.lat, near.lng)) {
    params['focus.point.lat'] = near.lat;
    params['focus.point.lon'] = near.lng;
  }
  const { data } = await http.get('https://api.openrouteservice.org/geocode/autocomplete', { params });
  return (data.features || []).map((f) => ({
    label: f.properties.label,
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
  }));
}

async function suggest(q, near) {
  const text = String(q || '').trim();
  if (text.length < 2) return [];
  const key = `s:${text.toLowerCase()}:${near ? `${near.lat.toFixed(1)},${near.lng.toFixed(1)}` : ''}`;
  const hit = cacheGet(key);
  if (hit) return hit;

  let results = [];
  const providers = config.orsKey ? [orsSuggest, photonSuggest] : [photonSuggest];
  for (const provider of providers) {
    try {
      results = await provider(text, near);
      if (results.length) break;
    } catch (err) {
      log.warn(`[maps] suggest via ${provider.name} failed: ${err.message}`);
    }
  }
  if (results.length) cacheSet(key, results, 5 * 60 * 1000);
  return results;
}

// ---------------- Reverse geocode ----------------
async function reverse(lat, lng) {
  const fallback = { label: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng };
  const key = `r:${lat.toFixed(4)},${lng.toFixed(4)}`;
  const hit = cacheGet(key);
  if (hit) return hit;
  try {
    let label = '';
    if (config.orsKey) {
      const { data } = await http.get('https://api.openrouteservice.org/geocode/reverse', {
        params: { api_key: config.orsKey, 'point.lat': lat, 'point.lon': lng, size: 1 },
      });
      label = data.features?.[0]?.properties?.label || '';
    }
    if (!label) {
      const { data } = await http.get('https://photon.komoot.io/reverse', { params: { lat, lon: lng, lang: 'en' } });
      label = data.features?.[0] ? photonLabel(data.features[0].properties || {}) : '';
    }
    const result = label ? { label, lat, lng } : fallback;
    if (label) cacheSet(key, result, 30 * 60 * 1000);
    return result;
  } catch (err) {
    log.warn(`[maps] reverse failed: ${err.message}`);
    return fallback;
  }
}

// ---------------- Routing ----------------
function shape(distanceM, durationS, coordinates, approx = false) {
  return {
    distance: { value: Math.round(distanceM), text: formatDistance(distanceM) },
    duration: { value: Math.round(durationS), text: formatDuration(durationS) },
    coordinates: downsample(coordinates, 400),
    approx,
  };
}

async function orsRoute(o, d) {
  const { data } = await http.get('https://api.openrouteservice.org/v2/directions/driving-car', {
    params: { api_key: config.orsKey, start: `${o.lng},${o.lat}`, end: `${d.lng},${d.lat}` },
  });
  const f = data.features?.[0];
  if (!f) throw new Error('No ORS route');
  const s = f.properties.summary;
  return shape(s.distance, s.duration, f.geometry.coordinates.map((c) => [c[1], c[0]]));
}

async function osrmRoute(o, d) {
  const url = `https://router.project-osrm.org/route/v1/driving/${o.lng},${o.lat};${d.lng},${d.lat}`;
  const { data } = await http.get(url, { params: { overview: 'full', geometries: 'geojson' } });
  const r = data.routes?.[0];
  if (data.code !== 'Ok' || !r) throw new Error('No OSRM route');
  return shape(r.distance, r.duration, r.geometry.coordinates.map((c) => [c[1], c[0]]));
}

/** Last resort so the product never hard-fails when a free routing API is down */
function approximateRoute(o, d) {
  const meters = haversine(o, d) * 1.35;
  const seconds = meters / (25 / 3.6);
  return shape(meters, seconds, interpolateLine(o, d, 24), true);
}

async function getRoute(origin, destination) {
  if (!origin || !destination || !isValidCoord(origin.lat, origin.lng) || !isValidCoord(destination.lat, destination.lng)) {
    const err = new Error('Valid origin and destination coordinates are required');
    err.status = 400;
    throw err;
  }
  const r4 = (n) => n.toFixed(4);
  const key = `d:${r4(origin.lat)},${r4(origin.lng)}>${r4(destination.lat)},${r4(destination.lng)}`;
  const hit = cacheGet(key);
  if (hit) return hit;

  const providers = config.orsKey ? [orsRoute, osrmRoute] : [osrmRoute];
  for (const provider of providers) {
    try {
      const route = await provider(origin, destination);
      cacheSet(key, route, 10 * 60 * 1000);
      return route;
    } catch (err) {
      log.warn(`[maps] route via ${provider.name} failed: ${err.message}`);
    }
  }
  return approximateRoute(origin, destination);
}

module.exports = { suggest, reverse, getRoute, approximateRoute };
