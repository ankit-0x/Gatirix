const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { VEHICLE_TYPES } = require('../config/constants');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true, default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  { _id: false },
);

const captainSchema = new mongoose.Schema(
  {
    fullname: {
      firstname: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
      lastname: { type: String, trim: true, maxlength: 40, default: '' },
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    phone: { type: String, trim: true, default: '', maxlength: 20 },
    password: { type: String, required: true, select: false },
    vehicle: {
      color: { type: String, required: true, trim: true, minlength: 3, maxlength: 30 },
      plate: { type: String, required: true, trim: true, uppercase: true, minlength: 3, maxlength: 20 },
      model: { type: String, trim: true, maxlength: 40, default: '' },
      capacity: { type: Number, required: true, min: 1, max: 10 },
      vehicleType: { type: String, required: true, enum: VEHICLE_TYPES },
    },
    isOnline: { type: Boolean, default: false },
    location: { type: pointSchema, default: undefined },
    heading: { type: Number, default: 0 },
    locationUpdatedAt: { type: Date },
    currentRide: { type: mongoose.Schema.Types.ObjectId, ref: 'ride', default: null },
    ratingSum: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    ridesCompleted: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        ret.rating = ret.ratingCount ? Math.round((ret.ratingSum / ret.ratingCount) * 10) / 10 : null;
        delete ret.ratingSum;
        if (ret.location && Array.isArray(ret.location.coordinates)) {
          ret.location = { lat: ret.location.coordinates[1], lng: ret.location.coordinates[0] };
        }
        return ret;
      },
    },
  },
);

captainSchema.index({ location: '2dsphere' });
captainSchema.index({ isOnline: 1, currentRide: 1, 'vehicle.vehicleType': 1 });

captainSchema.methods.generateAuthToken = function generateAuthToken() {
  return jwt.sign({ id: this._id, role: 'captain' }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
};

captainSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

captainSchema.statics.hashPassword = function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
};

module.exports = mongoose.model('captain', captainSchema);
