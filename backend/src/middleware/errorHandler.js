const AppError = require('../utils/AppError');
const env = require('../config/env');

const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route introuvable : ${req.method} ${req.originalUrl}`, 404));
};

const handleMongooseError = (err) => {
  if (err.name === 'CastError') {
    return new AppError(`Identifiant invalide pour le champ ${err.path} : ${err.value}`, 400);
  }
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {}).join(', ');
    return new AppError(`Valeur en double détectée sur : ${fields}`, 409);
  }
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return new AppError('Erreur de validation des données', 400, messages);
  }
  return err;
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const normalizedError = handleMongooseError(err);
  const statusCode = normalizedError.statusCode || 500;
  const status = normalizedError.status || 'error';

  const response = {
    success: false,
    status,
    message: normalizedError.message || 'Erreur interne du serveur',
  };

  if (normalizedError.details) {
    response.details = normalizedError.details;
  }

  if (env.nodeEnv === 'development') {
    response.stack = normalizedError.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
