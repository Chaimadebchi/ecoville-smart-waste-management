const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async () => {
  const conn = await mongoose.connect(env.mongoUri);
  console.log(`MongoDB connecté : ${conn.connection.host} (base: ${conn.connection.name})`);
  return conn;
};

module.exports = connectDB;
