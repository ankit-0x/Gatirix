const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true, index: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, maxlength: 120 },
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'ride' },
    // payment gateway reference - unique so a payment can never be credited twice
    externalId: { type: String, unique: true, sparse: true },
    balanceAfter: { type: Number },
  },
  { timestamps: true },
);

transactionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('transaction', transactionSchema);
