const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');

const savedPlaceSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true, maxlength: 30 },
  address: { type: String, required: true, trim: true, maxlength: 300 },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
});

const userSchema = new mongoose.Schema(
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
    walletBalance: { type: Number, default: 0, min: 0 },
    ratingSum: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    ridesCompleted: { type: Number, default: 0 },
    co2Grams: { type: Number, default: 0 },
    savedPlaces: { type: [savedPlaceSchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        ret.rating = ret.ratingCount ? Math.round((ret.ratingSum / ret.ratingCount) * 10) / 10 : null;
        delete ret.ratingSum;
        return ret;
      },
    },
  },
);

userSchema.methods.generateAuthToken = function generateAuthToken() {
  return jwt.sign({ id: this._id, role: 'user' }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
};

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.statics.hashPassword = function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
};

module.exports = mongoose.model('user', userSchema);
