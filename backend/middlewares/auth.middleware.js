const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/httpError');
const User = require('../models/user.model');
const Captain = require('../models/captain.model');
const BlacklistToken = require('../models/blacklistToken.model');

function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function resolveAuth(req, allowedRoles) {
  const token = extractToken(req);
  if (!token) throw new HttpError(401, 'Please log in to continue');

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }

  if (!allowedRoles.includes(decoded.role)) {
    throw new HttpError(403, 'This action is not available for your account type');
  }
  if (await BlacklistToken.exists({ token })) {
    throw new HttpError(401, 'You have been logged out. Please log in again.');
  }

  const Model = decoded.role === 'captain' ? Captain : User;
  const doc = await Model.findById(decoded.id);
  if (!doc) throw new HttpError(401, 'Account not found');

  req.auth = { id: doc._id, role: decoded.role, token };
  if (decoded.role === 'captain') req.captain = doc;
  else req.user = doc;
}

const guard = (...roles) => async (req, res, next) => {
  try {
    await resolveAuth(req, roles);
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  extractToken,
  authUser: guard('user'),
  authCaptain: guard('captain'),
  authAny: guard('user', 'captain'),
};
