const Bac = require('../models/Bac');
const PointCollecte = require('../models/PointCollecte');
const AppError = require('../utils/AppError');
const { assertValidObjectId, parsePagination } = require('../utils/validation');

const assertPointCollecteExists = async (pointCollecteId) => {
  assertValidObjectId(pointCollecteId, 'Identifiant point de collecte');
  const point = await PointCollecte.findById(pointCollecteId).lean();
  if (!point) {
    throw new AppError('Point de collecte associé introuvable.', 404);
  }
  return point;
};

const listBacs = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.pointCollecteId) {
    assertValidObjectId(query.pointCollecteId, 'Identifiant point de collecte');
    filter.pointCollecteId = query.pointCollecteId;
  }

  if (query.type) filter.type = String(query.type).trim().toLowerCase();
  if (query.etat) filter.etat = String(query.etat).trim().toLowerCase();
  if (query.disponible !== undefined) {
    filter.disponible = String(query.disponible).toLowerCase() === 'true';
  }

  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ code: regex }, { emplacementPrecision: regex }];
  }

  const [bacs, total] = await Promise.all([
    Bac.find(filter)
      .populate({
        path: 'pointCollecteId',
        select: 'code nom adresse localisation zoneId',
        populate: { path: 'zoneId', select: 'code nom' },
      })
      .sort({ code: 1 })
      .skip(skip)
      .limit(limit),
    Bac.countDocuments(filter),
  ]);

  return {
    bacs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getBacById = async (bacId) => {
  assertValidObjectId(bacId, 'Identifiant bac');

  const bac = await Bac.findById(bacId).populate({
    path: 'pointCollecteId',
    select: 'code nom adresse localisation zoneId',
    populate: { path: 'zoneId', select: 'code nom' },
  });

  if (!bac) {
    throw new AppError('Bac introuvable.', 404);
  }
  return bac;
};

const createBac = async (payload = {}) => {
  const {
    code,
    pointCollecteId,
    type,
    capaciteLitres,
    niveauRemplissage,
    etat,
    disponible,
    emplacementPrecision,
  } = payload;

  if (!code || !pointCollecteId || !type || capaciteLitres === undefined) {
    throw new AppError(
      'Les champs code, pointCollecteId, type et capaciteLitres sont obligatoires.',
      400
    );
  }

  await assertPointCollecteExists(pointCollecteId);

  const bac = await Bac.create({
    code: String(code).trim().toUpperCase(),
    pointCollecteId,
    type: String(type).trim().toLowerCase(),
    capaciteLitres: Number(capaciteLitres),
    ...(niveauRemplissage !== undefined ? { niveauRemplissage: Number(niveauRemplissage) } : {}),
    ...(etat !== undefined ? { etat: String(etat).trim().toLowerCase() } : {}),
    ...(disponible !== undefined ? { disponible: Boolean(disponible) } : {}),
    emplacementPrecision: emplacementPrecision ? String(emplacementPrecision).trim() : '',
  });

  await bac.populate('pointCollecteId', 'code nom adresse');
  return bac;
};

const updateBac = async (bacId, payload = {}) => {
  assertValidObjectId(bacId, 'Identifiant bac');

  const bac = await Bac.findById(bacId);
  if (!bac) {
    throw new AppError('Bac introuvable.', 404);
  }

  if (payload.pointCollecteId !== undefined) {
    await assertPointCollecteExists(payload.pointCollecteId);
    bac.pointCollecteId = payload.pointCollecteId;
  }

  if (payload.code !== undefined) bac.code = String(payload.code).trim().toUpperCase();
  if (payload.type !== undefined) bac.type = String(payload.type).trim().toLowerCase();
  if (payload.capaciteLitres !== undefined) bac.capaciteLitres = Number(payload.capaciteLitres);
  if (payload.niveauRemplissage !== undefined) {
    bac.niveauRemplissage = Number(payload.niveauRemplissage);
  }
  if (payload.etat !== undefined) bac.etat = String(payload.etat).trim().toLowerCase();
  if (payload.disponible !== undefined) bac.disponible = Boolean(payload.disponible);
  if (payload.emplacementPrecision !== undefined) {
    bac.emplacementPrecision = String(payload.emplacementPrecision).trim();
  }

  await bac.save();
  await bac.populate('pointCollecteId', 'code nom adresse');
  return bac;
};

const deleteBac = async (bacId) => {
  assertValidObjectId(bacId, 'Identifiant bac');

  const bac = await Bac.findById(bacId);
  if (!bac) {
    throw new AppError('Bac introuvable.', 404);
  }

  await Bac.deleteOne({ _id: bac._id });
};

module.exports = {
  listBacs,
  getBacById,
  createBac,
  updateBac,
  deleteBac,
};
