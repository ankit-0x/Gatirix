const rateLimit = require('express-rate-limit');

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });

module.exports = {
  globalLimiter: make(15 * 60 * 1000, 600, 'Too many requests. Please slow down.'),
  authLimiter: make(15 * 60 * 1000, 30, 'Too many login attempts. Try again in a few minutes.'),
  searchLimiter: make(60 * 1000, 90, 'Too many searches. Please slow down.'),
};
