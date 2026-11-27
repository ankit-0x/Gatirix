require('dotenv').config({ quiet: true });

const num = (v, d) => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isFinite(n) ? n : d;
};

const env = process.env.NODE_ENV || 'development';
const isProd = env === 'production';

const config = {
  env,
  isProd,
  port: num(process.env.PORT, 5000),
  mongoUrl: process.env.MONGO_URL || process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-only-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtExpirySeconds: 0, // derived from JWT_EXPIRES_IN below
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
  orsKey: process.env.ORS_API_KEY || '',
  dispatchRadiusKm: num(process.env.DISPATCH_RADIUS_KM, 8),
  searchTimeoutMs: num(process.env.RIDE_SEARCH_TIMEOUT_MS, 180000),
  welcomeBonus: num(process.env.WELCOME_BONUS, 100),
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
  },
};

// "7d", "12h", "30m", "3600" -> seconds (used for the logout blacklist TTL so it matches the JWT lifetime)
function toSeconds(value, fallback) {
  const m = /^(\d+)\s*([smhd]?)$/i.exec(String(value).trim());
  if (!m) return fallback;
  const unit = { '': 1, s: 1, m: 60, h: 3600, d: 86400 }[m[2].toLowerCase()];
  return Number(m[1]) * unit;
}
config.jwtExpirySeconds = toSeconds(config.jwtExpiresIn, 7 * 86400);

config.assertValid = () => {
  const problems = [];
  if (!config.mongoUrl) problems.push('MONGO_URL is not set');
  if (!config.jwtSecret) problems.push('JWT_SECRET is not set');
  if (isProd && config.jwtSecret && config.jwtSecret.length < 24)
    problems.push('JWT_SECRET must be at least 24 characters in production');
  if (isProd && !config.corsOrigins.length) problems.push('CORS_ORIGIN must be set in production (your Vercel URL)');
  if (problems.length) throw new Error(`Invalid configuration: ${problems.join('; ')}`);
  if (!process.env.JWT_SECRET) {
    process.stderr.write('[config] JWT_SECRET not set - using an insecure development secret.\n');
  }
};

module.exports = config;