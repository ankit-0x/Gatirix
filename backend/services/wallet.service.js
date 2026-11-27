const User = require('../models/user.model');
const Transaction = require('../models/transaction.model');
const HttpError = require('../utils/httpError');

async function credit(userId, amount, reason, { ride, externalId } = {}) {
  if (!Number.isFinite(amount) || amount <= 0) throw new HttpError(400, 'Invalid amount');

  let tx = null;
  if (externalId) {
    try {
      tx = await Transaction.create({ user: userId, type: 'credit', amount, reason, ride, externalId });
    } catch (err) {
      if (err.code === 11000) throw new HttpError(409, 'This payment was already processed');
      throw err;
    }
  }

  const user = await User.findByIdAndUpdate(userId, { $inc: { walletBalance: amount } }, { returnDocument: 'after' });
  if (!user) throw new HttpError(404, 'Account not found');

  if (tx) {
    tx.balanceAfter = user.walletBalance;
    await tx.save();
  } else {
    await Transaction.create({ user: userId, type: 'credit', amount, reason, ride, balanceAfter: user.walletBalance });
  }
  return user;
}

/** Atomically debits exactly `amount`. Returns the updated user, or null if the balance is too low. */
async function debitExact(userId, amount, reason, { ride } = {}) {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const user = await User.findOneAndUpdate(
    { _id: userId, walletBalance: { $gte: amount } },
    { $inc: { walletBalance: -amount } },
    { returnDocument: 'after' },
  );
  if (!user) return null;
  await Transaction.create({ user: userId, type: 'debit', amount, reason, ride, balanceAfter: user.walletBalance });
  return user;
}

/** Debits min(amount, balance). Returns the amount actually charged. */
async function debitUpTo(userId, amount, reason, opts = {}) {
  const user = await User.findById(userId).select('walletBalance');
  if (!user || user.walletBalance <= 0) return 0;
  const charge = Math.min(amount, user.walletBalance);
  const updated = await debitExact(userId, charge, reason, opts);
  return updated ? charge : 0;
}

async function history(userId, limit = 30) {
  return Transaction.find({ user: userId }).sort({ createdAt: -1 }).limit(limit);
}

module.exports = { credit, debitExact, debitUpTo, history };
