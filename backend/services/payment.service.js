// Optional Razorpay integration for wallet top-ups (plain REST, no SDK needed).
const crypto = require('crypto');
const axios = require('axios');
const config = require('../config');
const log = require('../utils/logger');
const HttpError = require('../utils/httpError');

const enabled = () => !!(config.razorpay.keyId && config.razorpay.keySecret);
const auth = () => ({ username: config.razorpay.keyId, password: config.razorpay.keySecret });

async function createOrder(amountRupees, receipt) {
  if (!enabled()) throw new HttpError(503, 'Online payments are not configured');
  try {
    const { data } = await axios.post(
      'https://api.razorpay.com/v1/orders',
      { amount: Math.round(amountRupees * 100), currency: 'INR', receipt: String(receipt).slice(0, 40) },
      { auth: auth(), timeout: 10000 },
    );
    return data;
  } catch (err) {
    log.error('[razorpay] order failed:', err.response?.data || err.message);
    throw new HttpError(502, 'Could not start the payment. Please try again.');
  }
}

function verifySignature(orderId, paymentId, signature) {
  const expected = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function fetchPayment(paymentId) {
  try {
    const { data } = await axios.get(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      auth: auth(),
      timeout: 10000,
    });
    return data;
  } catch (err) {
    log.error('[razorpay] fetch payment failed:', err.response?.data || err.message);
    throw new HttpError(502, 'Could not verify the payment with the bank');
  }
}

module.exports = { enabled, createOrder, verifySignature, fetchPayment };
