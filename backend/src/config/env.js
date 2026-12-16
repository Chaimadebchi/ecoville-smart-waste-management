const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const rawJwtSecret = process.env.JWT_SECRET;

if (nodeEnv === 'production' && (!rawJwtSecret || rawJwtSecret.trim().length < 16)) {
  throw new Error(
    'Configuration invalide : JWT_SECRET doit être défini (minimum 16 caractères) en production.'
  );
}

const env = {
  nodeEnv,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gestion_collecte_dechets',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  jwtSecret: rawJwtSecret || 'dev_local_jwt_secret_only',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
};

module.exports = env;
