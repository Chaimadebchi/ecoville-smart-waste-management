const mongoose = require('mongoose');
const AppError = require('./AppError');

const assertValidObjectId = (id, label = 'Identifiant') => {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`${label} invalide.`, 400);
  }
};

const parsePagination = (query = {}) => {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

module.exports = {
  assertValidObjectId,
  parsePagination,
};
