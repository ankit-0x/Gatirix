const mongoose = require('mongoose');
const config = require('../config');

async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUrl, { serverSelectionTimeoutMS: 15000 });
  return mongoose.connection;
}

module.exports = connectDB;
