const mongoose = require('mongoose');
const { VEHICLE_TYPES, PREFERENCES } = require('../config/constants');

const placeSchema = new mongoose.Schema(
  {
    address: { type: String, required: true, trim: true, maxlength: 300 },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false },
);

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
);

const ratingSchema = new mongoose.Schema(
  {
    stars: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
  {
    from: { type: String, enum: ['user', 'captain'], required: true },
    text: { type: String, required: true, maxlength: 500 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const sosSchema = new mongoose.Schema(
  {
    by: { type: String, enum: ['user', 'captain'], required: true },
    lat: Number,
    lng: Number,
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const rideSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true, index: true },
    captain: { type: mongoose.Schema.Types.ObjectId, ref: 'captain', index: true },
    status: {
      type: String,
      enum: ['searching', 'accepted', 'arrived', 'ongoing', 'completed', 'cancelled', 'expired'],
      default: 'searching',
      index: true,
    },
    pickup: { type: placeSchema, required: true },
    destination: { type: placeSchema, required: true },
    pickupGeo: { type: pointSchema, required: true },
    vehicleType: { type: String, enum: VEHICLE_TYPES, required: true },
    preferences: { type: [{ type: String, enum: PREFERENCES }], default: [] },
    distance: { type: Number, required: true }, // metres
    duration: { type: Number, required: true }, // seconds
    route: { type: [[Number]], default: undefined, select: false }, // [[lat,lng],...] pickup -> destination

    fare: { type: Number, required: true },
    fareBreakdown: { type: mongoose.Schema.Types.Mixed },
    promoCode: { type: String, default: '' },
    discount: { type: Number, default: 0 },
    surgeMultiplier: { type: Number, default: 1 },
    paymentMethod: { type: String, enum: ['cash', 'wallet'], default: 'cash' },
    paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    tip: { type: Number, default: 0 },
    captainEarning: { type: Number, default: 0 },
    co2Grams: { type: Number, default: 0 },
    co2SavedGrams: { type: Number, default: 0 },

    otp: { type: String, select: false, required: true },
    otpAttempts: { type: Number, default: 0 },
    shareToken: { type: String, required: true, unique: true },

    searchStartedAt: { type: Date, default: Date.now },
    offeredTo: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    rejectedBy: { type: [mongoose.Schema.Types.ObjectId], default: [] },

    acceptedAt: Date,
    arrivedAt: Date,
    startedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
    cancelledBy: { type: String, enum: ['user', 'captain', 'system'] },
    cancelReason: { type: String, maxlength: 200 },
    cancellationFee: { type: Number, default: 0 },

    ratingByUser: { type: ratingSchema, default: undefined },
    ratingByCaptain: { type: ratingSchema, default: undefined },

    messages: { type: [messageSchema], default: [], select: false },
    sos: { type: [sosSchema], default: [] },
  },
  { timestamps: true },
);

rideSchema.index({ user: 1, createdAt: -1 });
rideSchema.index({ captain: 1, createdAt: -1 });
rideSchema.index({ status: 1, searchStartedAt: 1 });
rideSchema.index({ pickupGeo: '2dsphere' });

module.exports = mongoose.model('ride', rideSchema);
