const User = require('../models/user.model');
const BlacklistToken = require('../models/blacklistToken.model');
const HttpError = require('../utils/httpError');
const config = require('../config');
const wallet = require('../services/wallet.service');

exports.register = async (req, res) => {
  const { firstname, lastname = '', email, phone = '', password } = req.body;
  if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists');

  const user = await User.create({
    fullname: { firstname, lastname },
    email,
    phone,
    password: await User.hashPassword(password),
  });
  if (config.welcomeBonus > 0) await wallet.credit(user._id, config.welcomeBonus, 'Welcome bonus 🎉');

  const fresh = await User.findById(user._id);
  res.status(201).json({ token: fresh.generateAuthToken(), user: fresh });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Invalid email or password');
  }
  res.json({ token: user.generateAuthToken(), user: await User.findById(user._id) });
};

exports.profile = async (req, res) => {
  res.json({ user: req.user });
};

exports.updateProfile = async (req, res) => {
  const { firstname, lastname, phone } = req.body;
  const set = {};
  if (firstname !== undefined) set['fullname.firstname'] = firstname;
  if (lastname !== undefined) set['fullname.lastname'] = lastname;
  if (phone !== undefined) set.phone = phone;
  const user = await User.findByIdAndUpdate(req.user._id, { $set: set }, { returnDocument: 'after', runValidators: true });
  res.json({ user });
};

exports.addPlace = async (req, res) => {
  if (req.user.savedPlaces.length >= 10) throw new HttpError(400, 'You can save up to 10 places');
  const { label, address, lat, lng } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $push: { savedPlaces: { label, address, lat, lng } } },
    { returnDocument: 'after', runValidators: true },
  );
  res.status(201).json({ user });
};

exports.removePlace = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user._id, { $pull: { savedPlaces: { _id: req.params.placeId } } }, { returnDocument: 'after' });
  res.json({ user });
};

exports.logout = async (req, res) => {
  await BlacklistToken.updateOne({ token: req.auth.token }, { $setOnInsert: { createdAt: new Date() } }, { upsert: true });
  res.json({ message: 'Logged out' });
};
