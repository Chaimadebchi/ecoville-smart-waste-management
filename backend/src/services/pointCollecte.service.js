const mongoose = require('mongoose');
const PointCollecte = require('../models/PointCollecte');
const Zone = require('../models/Zone');
const AppError = require('../utils/AppError');
const { assertValidObjectId, parsePagination } = require('../utils/validation');

const extractGeoPoint = (payload = {}) => {
  let lng;
  let lat;

  if (payload.localisation && Array.isArray(payload.localisation.coordinates)) {
    [lng, lat] = payload.localisation.coordinates;
  } else if (payload.longitude !== undefined || payload.latitude !== undefined) {
    lng = Number(payload.longitude);
    lat = Number(payload.latitude);
  } else {
    return null;
  }

  if (
    typeof lng !== 'number' ||
    typeof lat !== 'number' ||
    Number.isNaN(lng) ||
    Number.isNaN(lat) ||
    lng < -180 ||
    lng > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    throw new AppError(
      'Coordonnées GPS invalides : latitude doit être entre -90 et 90, longitude entre -180 et 180.',
      400
    );
  }

  return {
    type: 'Point',
    coordinates: [lng, lat],
  };
};

const assertActiveZone = async (zoneId) => {
  assertValidObjectId(zoneId, 'Identifiant zone');
  const zone = await Zone.findById(zoneId).lean();
  if (!zone) {
    throw new AppError('Zone de rattachement introuvable.', 404);
  }
  if (!zone.actif) {
    throw new AppError('Impossible de rattacher un point à une zone inactive (RG08).', 400);
  }
  return zone;
};

const listPointsCollecte = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.zoneId) {
    assertValidObjectId(query.zoneId, 'Identifiant zone');
    filter.zoneId = query.zoneId;
  }

  if (query.statut) {
    filter.statut = String(query.statut).trim().toLowerCase();
  }

  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ code: regex }, { nom: regex }, { adresse: regex }];
  }

  const [points, total] = await Promise.all([
    PointCollecte.find(filter)
      .populate('zoneId', 'code nom actif')
      .sort({ nom: 1 })
      .skip(skip)
      .limit(limit),
    PointCollecte.countDocuments(filter),
  ]);

  return {
    points,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getPointCollecteById = async (pointId) => {
  assertValidObjectId(pointId, 'Identifiant point de collecte');

  const point = await PointCollecte.findById(pointId).populate('zoneId', 'code nom actif');
  if (!point) {
    throw new AppError('Point de collecte introuvable.', 404);
  }
  return point;
};

const createPointCollecte = async (payload = {}) => {
  const { code, nom, adresse, zoneId, statut, description } = payload;

  if (!code || !nom || !adresse || !zoneId) {
    throw new AppError(
      'Les champs code, nom, adresse et zoneId sont obligatoires.',
      400
    );
  }

  const localisation = extractGeoPoint(payload);
  if (!localisation) {
    throw new AppError(
      'Les coordonnées GPS (latitude/longitude ou localisation GeoJSON Point) sont obligatoires.',
      400
    );
  }

  await assertActiveZone(zoneId);

  const point = await PointCollecte.create({
    code: String(code).trim().toUpperCase(),
    nom: String(nom).trim(),
    adresse: String(adresse).trim(),
    zoneId,
    localisation,
    ...(statut !== undefined ? { statut: String(statut).trim().toLowerCase() } : {}),
    description: description ? String(description).trim() : '',
  });

  await point.populate('zoneId', 'code nom actif');
  return point;
};

const updatePointCollecte = async (pointId, payload = {}) => {
  assertValidObjectId(pointId, 'Identifiant point de collecte');

  const point = await PointCollecte.findById(pointId);
  if (!point) {
    throw new AppError('Point de collecte introuvable.', 404);
  }

  if (payload.zoneId !== undefined) {
    await assertActiveZone(payload.zoneId);
    point.zoneId = payload.zoneId;
  }

  if (
    payload.localisation !== undefined ||
    payload.latitude !== undefined ||
    payload.longitude !== undefined
  ) {
    const localisation = extractGeoPoint(payload);
    if (!localisation) {
      throw new AppError('Coordonnées GPS invalides.', 400);
    }
    point.localisation = localisation;
  }

  if (payload.code !== undefined) point.code = String(payload.code).trim().toUpperCase();
  if (payload.nom !== undefined) point.nom = String(payload.nom).trim();
  if (payload.adresse !== undefined) point.adresse = String(payload.adresse).trim();
  if (payload.statut !== undefined) point.statut = String(payload.statut).trim().toLowerCase();
  if (payload.description !== undefined) point.description = String(payload.description).trim();

  await point.save();
  await point.populate('zoneId', 'code nom actif');
  return point;
};

const deletePointCollecte = async (pointId) => {
  assertValidObjectId(pointId, 'Identifiant point de collecte');

  const point = await PointCollecte.findById(pointId);
  if (!point) {
    throw new AppError('Point de collecte introuvable.', 404);
  }

  if (mongoose.models.Bac) {
    const hasBacs = await mongoose.models.Bac.exists({ pointCollecteId: point._id });
    if (hasBacs) {
      throw new AppError(
        'Impossible de supprimer ce point de collecte car des bacs y sont rattachés. Passez son statut à inactif.',
        409
      );
    }
  }

  if (mongoose.models.Tournee) {
    const hasTournees = await mongoose.models.Tournee.exists({
      'etapes.pointCollecteId': point._id,
    });
    if (hasTournees) {
      throw new AppError(
        'Impossible de supprimer ce point de collecte car il est référencé dans des étapes de tournée. Passez son statut à inactif.',
        409
      );
    }
  }

  await PointCollecte.deleteOne({ _id: point._id });
};

module.exports = {
  listPointsCollecte,
  getPointCollecteById,
  createPointCollecte,
  updatePointCollecte,
  deletePointCollecte,
};
