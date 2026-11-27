const User = require('../models/user.model');
const wallet = require('../services/wallet.service');
const payment = require('../services/payment.service');
const config = require('../config');
const HttpError = require('../utils/httpError');

exports.get = async (req, res) => {
  const user = await User.findById(req.user._id).select('walletBalance');
  const transactions = await wallet.history(req.user._id);
  res.json({ balance: user.walletBalance, transactions, onlinePayments: payment.enabled() });
};

exports.createOrder = async (req, res) => {
  const order = await payment.createOrder(req.body.amount, `u${req.user._id}`);
  res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: config.razorpay.keyId });
};

exports.verifyPayment = async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (!payment.verifySignature(orderId, paymentId, signature)) throw new HttpError(400, 'Payment verification failed');

  const p = await payment.fetchPayment(paymentId);
  if (p.order_id !== orderId) throw new HttpError(400, 'Payment does not match the order');
  if (!['captured', 'authorized'].includes(p.status)) throw new HttpError(402, 'Payment was not completed');

  const user = await wallet.credit(req.user._id, p.amount / 100, 'Wallet top-up', { externalId: paymentId });
  res.json({ balance: user.walletBalance });
};