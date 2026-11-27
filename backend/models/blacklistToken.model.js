const mongoose = require('mongoose');
const config = require('../config');

const blacklistTokenSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true },
  // Auto-removed by MongoDB once the JWT would have expired anyway
  createdAt: { type: Date, default: Date.now, expires: config.jwtExpirySeconds },
});

module.exports = mongoose.model('BlacklistToken', blacklistTokenSchema);
