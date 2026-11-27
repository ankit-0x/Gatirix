const config = require('../config');
const { VEHICLES, PROMOS, PREFERENCES } = require('../config/constants');
const payment = require('../services/payment.service');

exports.get = (req, res) => {
  res.json({
    brand: 'Gatirix',
    razorpayKeyId: payment.enabled() ? config.razorpay.keyId : null,
    vehicles: Object.values(VEHICLES).map(({ key, name, capacity }) => ({ key, name, capacity })),
    promos: Object.values(PROMOS).map(({ code, description }) => ({ code, description })),
    preferences: PREFERENCES,
  });
};