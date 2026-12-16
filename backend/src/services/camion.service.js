const mongoose = require('mongoose');
const Camion = require('../models/Camion');
const AppError = require('../utils/AppError');
const { assertValidObjectId, parsePagination } = require('../utils/validation');

const listCamions = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.etat) {
    filter.etat = String(query.etat).trim().toLowerCase();
  }

  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { immatriculation: regex },
      { 'informationsTechniques.marque': regex },
      { 'informationsTechniques.modele': regex },
    ];
  }

  const [camions, total] = await Promise.all([
    Camion.find(filter).sort({ immatriculation: 1 }).skip(skip).limit(limit),
    Camion.countDocuments(filter),
  ]);

  return {
    camions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getCamionById = async (camionId) => {
  assertValidObjectId(camionId, 'Identifiant camion');

  const camion = await Camion.findById(camionId);
  if (!camion) {
    throw new AppError('Camion introuvable.', 404);
  }
  return camion;
};

const sanitizeInformationsTechniques = (raw = {}) => {
  if (!raw || typeof raw !== 'object') return {};
  const clean = {};
  if (raw.marque !== undefined) clean.marque = String(raw.marque).trim();
  if (raw.modele !== undefined) clean.modele = String(raw.modele).trim();
  if (raw.annee !== undefined && raw.annee !== '') clean.annee = Number(raw.annee);
  if (raw.carburant !== undefined) clean.carburant = String(raw.carburant).trim();
  return clean;
};

const createCamion = async (payload = {}) => {
  const { immatriculation, capaciteKg, etat, kilometrage, informationsTechniques } = payload;

  if (!immatriculation || capaciteKg === undefined) {
    throw new AppError(
      "Les champs immatriculation et capaciteKg sont obligatoires.",
      400
    );
  }

  return Camion.create({
    immatriculation: String(immatriculation).trim().toUpperCase(),
    capaciteKg: Number(capaciteKg),
    ...(etat !== undefined ? { etat: String(etat).trim().toLowerCase() } : {}),
    ...(kilometrage !== undefined ? { kilometrage: Number(kilometrage) } : {}),
    ...(informationsTechniques
      ? { informationsTechniques: sanitizeInformationsTechniques(informationsTechniques) }
      : {}),
  });
};

const updateCamion = async (camionId, payload = {}) => {
  assertValidObjectId(camionId, 'Identifiant camion');

  const camion = await Camion.findById(camionId);
  if (!camion) {
    throw new AppError('Camion introuvable.', 404);
  }

  if (payload.immatriculation !== undefined) {
    camion.immatriculation = String(payload.immatriculation).trim().toUpperCase();
  }
  if (payload.capaciteKg !== undefined) camion.capaciteKg = Number(payload.capaciteKg);
  if (payload.etat !== undefined) camion.etat = String(payload.etat).trim().toLowerCase();
  if (payload.kilometrage !== undefined) camion.kilometrage = Number(payload.kilometrage);
  if (payload.informationsTechniques !== undefined) {
    const cleanInfo = sanitizeInformationsTechniques(payload.informationsTechniques);
    camion.informationsTechniques = {
      ...(camion.informationsTechniques?.toObject
        ? camion.informationsTechniques.toObject()
        : camion.informationsTechniques || {}),
      ...cleanInfo,
    };
  }

  await camion.save();
  return camion;
};

const deleteCamion = async (camionId) => {
  assertValidObjectId(camionId, 'Identifiant camion');

  const camion = await Camion.findById(camionId);
  if (!camion) {
    throw new AppError('Camion introuvable.', 404);
  }

  if (mongoose.models.Tournee) {
    const hasTournees = await mongoose.models.Tournee.exists({ camionId: camion._id });
    if (hasTournees) {
      throw new AppError(
        'Impossible de supprimer ce camion car il est référencé par des tournées. Passez son état à hors_service.',
        409
      );
    }
  }

  if (mongoose.models.Maintenance) {
    const hasMaintenances = await mongoose.models.Maintenance.exists({ camionId: camion._id });
    if (hasMaintenances) {
      throw new AppError(
        'Impossible de supprimer ce camion car il possède un historique de maintenance. Passez son état à hors_service.',
        409
      );
    }
  }

  await Camion.deleteOne({ _id: camion._id });
};

module.exports = {
  listCamions,
  getCamionById,
  createCamion,
  updateCamion,
  deleteCamion,
};
