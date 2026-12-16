const mongoose = require('mongoose');
const Zone = require('../models/Zone');
const AppError = require('../utils/AppError');
const { assertValidObjectId, parsePagination } = require('../utils/validation');

const listZones = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.actif !== undefined) {
    filter.actif = String(query.actif).toLowerCase() === 'true';
  }

  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ code: regex }, { nom: regex }, { description: regex }];
  }

  const [zones, total] = await Promise.all([
    Zone.find(filter).sort({ nom: 1 }).skip(skip).limit(limit),
    Zone.countDocuments(filter),
  ]);

  return {
    zones,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getZoneById = async (zoneId) => {
  assertValidObjectId(zoneId, 'Identifiant zone');

  const zone = await Zone.findById(zoneId);
  if (!zone) {
    throw new AppError('Zone introuvable.', 404);
  }
  return zone;
};

const createZone = async (payload = {}) => {
  const { code, nom, description, perimetre, actif } = payload;
  if (!code || !nom) {
    throw new AppError('Les champs code et nom sont obligatoires.', 400);
  }

  const zoneData = {
    code: String(code).trim().toUpperCase(),
    nom: String(nom).trim(),
    description: description ? String(description).trim() : '',
    ...(actif !== undefined ? { actif: Boolean(actif) } : {}),
    ...(perimetre ? { perimetre } : {}),
  };

  return Zone.create(zoneData);
};

const updateZone = async (zoneId, payload = {}) => {
  assertValidObjectId(zoneId, 'Identifiant zone');

  const zone = await Zone.findById(zoneId);
  if (!zone) {
    throw new AppError('Zone introuvable.', 404);
  }

  if (payload.code !== undefined) zone.code = String(payload.code).trim().toUpperCase();
  if (payload.nom !== undefined) zone.nom = String(payload.nom).trim();
  if (payload.description !== undefined) zone.description = String(payload.description).trim();
  if (payload.actif !== undefined) zone.actif = Boolean(payload.actif);
  if (payload.perimetre !== undefined) zone.perimetre = payload.perimetre;

  await zone.save();
  return zone;
};

const deleteZone = async (zoneId) => {
  assertValidObjectId(zoneId, 'Identifiant zone');

  const zone = await Zone.findById(zoneId);
  if (!zone) {
    throw new AppError('Zone introuvable.', 404);
  }

  if (mongoose.models.PointCollecte) {
    const hasPoints = await mongoose.models.PointCollecte.exists({ zoneId: zone._id });
    if (hasPoints) {
      throw new AppError(
        'Impossible de supprimer cette zone car des points de collecte y sont rattachés. Désactivez-la plutôt.',
        409
      );
    }
  }

  if (mongoose.models.Tournee) {
    const hasTournees = await mongoose.models.Tournee.exists({ zoneId: zone._id });
    if (hasTournees) {
      throw new AppError(
        'Impossible de supprimer cette zone car des tournées y sont rattachées. Désactivez-la plutôt.',
        409
      );
    }
  }

  await Zone.deleteOne({ _id: zone._id });
};

module.exports = {
  listZones,
  getZoneById,
  createZone,
  updateZone,
  deleteZone,
};
