const Releve = require('../models/Releve');
const Bac = require('../models/Bac');
const PointCollecte = require('../models/PointCollecte');
const AppError = require('../utils/AppError');
const { assertValidObjectId, parsePagination } = require('../utils/validation');
const alerteService = require('./alerte.service');

const listReleves = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.bacId) {
    assertValidObjectId(query.bacId, 'Identifiant bac');
    filter.bacId = query.bacId;
  }
  if (query.pointCollecteId) {
    assertValidObjectId(query.pointCollecteId, 'Identifiant point de collecte');
    filter.pointCollecteId = query.pointCollecteId;
  }
  if (query.source) {
    filter.source = String(query.source).trim().toLowerCase();
  }
  if (query.dateFrom || query.dateTo) {
    filter.dateReleve = {};
    if (query.dateFrom) {
      const from = new Date(query.dateFrom);
      if (!Number.isNaN(from.getTime())) filter.dateReleve.$gte = from;
    }
    if (query.dateTo) {
      const to = new Date(query.dateTo);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        filter.dateReleve.$lte = to;
      }
    }
  }

  const [releves, total] = await Promise.all([
    Releve.find(filter)
      .populate('bacId', 'code type capaciteLitres niveauRemplissage')
      .populate('pointCollecteId', 'code nom adresse')
      .populate('auteurId', 'nom prenom email')
      .populate('tourneeId', 'code statut')
      .sort({ dateReleve: -1 })
      .skip(skip)
      .limit(limit),
    Releve.countDocuments(filter),
  ]);

  return {
    releves,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const createManualReleve = async (payload = {}, requester) => {
  const { bacId, niveau, commentaire = '' } = payload;

  if (!bacId || niveau === undefined || niveau === '') {
    throw new AppError('Les champs bacId et niveau sont obligatoires.', 400);
  }
  assertValidObjectId(bacId, 'Identifiant bac');

  const numericNiveau = Number(niveau);
  if (Number.isNaN(numericNiveau) || numericNiveau < 0 || numericNiveau > 100) {
    throw new AppError('Le niveau de remplissage doit être compris entre 0 et 100.', 400);
  }

  const bac = await Bac.findById(bacId);
  if (!bac) {
    throw new AppError('Bac introuvable.', 404);
  }

  const now = new Date();
  const releve = await Releve.create({
    bacId: bac._id,
    pointCollecteId: bac.pointCollecteId,
    niveau: numericNiveau,
    source: 'manuel',
    auteurId: requester.id,
    commentaire: String(commentaire || '').trim(),
    dateReleve: now,
  });

  bac.niveauRemplissage = numericNiveau;
  bac.dernierReleveAt = now;
  await bac.save();

  const alertResult = await alerteService.evaluateBacFillAlert(bac, numericNiveau);

  await releve.populate([
    { path: 'bacId', select: 'code type capaciteLitres niveauRemplissage' },
    { path: 'pointCollecteId', select: 'code nom adresse' },
    { path: 'auteurId', select: 'nom prenom email' },
  ]);

  return {
    releve,
    bac,
    alertAction: alertResult.action,
    alerte: alertResult.alerte,
  };
};

const simulateReleves = async (payload = {}, requester) => {
  const { bacId, zoneId, incrementMin = 8, incrementMax = 25 } = payload;
  const minInc = Math.max(1, Math.min(50, Number(incrementMin) || 8));
  const maxInc = Math.max(minInc, Math.min(60, Number(incrementMax) || 25));

  const bacFilter = { etat: 'operationnel', disponible: true };
  if (bacId) {
    assertValidObjectId(bacId, 'Identifiant bac');
    bacFilter._id = bacId;
  } else if (zoneId) {
    assertValidObjectId(zoneId, 'Identifiant zone');
    const zonePoints = await PointCollecte.find({ zoneId }).select('_id').lean();
    bacFilter.pointCollecteId = { $in: zonePoints.map((p) => p._id) };
  }

  const bacs = await Bac.find(bacFilter);
  if (bacs.length === 0) {
    throw new AppError('Aucun bac opérationnel disponible pour la simulation.', 404);
  }

  const now = new Date();
  const createdReleves = [];
  const alertsTriggered = [];

  for (const bac of bacs) {
    const delta = Math.floor(Math.random() * (maxInc - minInc + 1)) + minInc;
    const nextNiveau = Math.min(100, (Number(bac.niveauRemplissage) || 0) + delta);

    const releve = await Releve.create({
      bacId: bac._id,
      pointCollecteId: bac.pointCollecteId,
      niveau: nextNiveau,
      source: 'simulation',
      auteurId: requester.id,
      commentaire: `Simulation capteur (+${delta}%)`,
      dateReleve: now,
    });

    bac.niveauRemplissage = nextNiveau;
    bac.dernierReleveAt = now;
    await bac.save();

    const alertResult = await alerteService.evaluateBacFillAlert(bac, nextNiveau);
    createdReleves.push(releve);
    if (alertResult.action === 'created' || alertResult.action === 'escalated') {
      alertsTriggered.push({
        bacCode: bac.code,
        action: alertResult.action,
        niveau: alertResult.alerte?.niveau,
      });
    }
  }

  return {
    simulatedCount: createdReleves.length,
    alertsTriggered,
  };
};

module.exports = {
  listReleves,
  createManualReleve,
  simulateReleves,
};
