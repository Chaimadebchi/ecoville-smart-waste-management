const Alerte = require('../models/Alerte');
const ParametreAlerte = require('../models/ParametreAlerte');
const AppError = require('../utils/AppError');
const { ROLES } = require('../constants/roles');
const { assertValidObjectId, parsePagination } = require('../utils/validation');
const notificationService = require('./notification.service');

const ACTIVE_ALERTE_STATUTS = ['ouverte', 'prise_en_charge'];
const VALID_PARAM_TYPES = ['global', 'ordures_menageres', 'recyclable', 'verre', 'organique'];

const listAlertParams = async () => {
  return ParametreAlerte.find({})
    .populate('modifiePar', 'nom prenom email')
    .sort({ typeBac: 1 });
};

const upsertAlertParam = async (typeBac, payload = {}, userId) => {
  const normalizedType = String(typeBac || '').trim().toLowerCase();
  if (!VALID_PARAM_TYPES.includes(normalizedType)) {
    throw new AppError(`Type de paramètre invalide : ${typeBac}`, 400);
  }

  const seuilAvertissement = Number(payload.seuilAvertissement);
  const seuilCritique = Number(payload.seuilCritique);
  const delaiMaxSansCollecteHeures =
    payload.delaiMaxSansCollecteHeures !== undefined
      ? Number(payload.delaiMaxSansCollecteHeures)
      : 48;

  if (
    Number.isNaN(seuilAvertissement) ||
    seuilAvertissement < 1 ||
    seuilAvertissement > 99
  ) {
    throw new AppError("Le seuil d'avertissement doit être compris entre 1 et 99.", 400);
  }
  if (Number.isNaN(seuilCritique) || seuilCritique <= seuilAvertissement || seuilCritique > 100) {
    throw new AppError(
      "Le seuil critique doit être strictement supérieur au seuil d'avertissement et <= 100.",
      400
    );
  }
  if (Number.isNaN(delaiMaxSansCollecteHeures) || delaiMaxSansCollecteHeures < 1) {
    throw new AppError('Le délai maximum sans collecte doit être >= 1 heure.', 400);
  }

  let param = await ParametreAlerte.findOne({ typeBac: normalizedType });
  if (!param) {
    param = await ParametreAlerte.create({
      typeBac: normalizedType,
      seuilAvertissement,
      seuilCritique,
      delaiMaxSansCollecteHeures,
      actif: payload.actif !== undefined ? Boolean(payload.actif) : true,
      modifiePar: userId,
    });
  } else {
    param.seuilAvertissement = seuilAvertissement;
    param.seuilCritique = seuilCritique;
    param.delaiMaxSansCollecteHeures = delaiMaxSansCollecteHeures;
    if (payload.actif !== undefined) param.actif = Boolean(payload.actif);
    param.modifiePar = userId;
    await param.save();
  }

  await param.populate('modifiePar', 'nom prenom email');
  return param;
};

const resolveThresholdsForBac = async (typeBac) => {
  const [specific, globalParam] = await Promise.all([
    ParametreAlerte.findOne({ typeBac, actif: true }).lean(),
    ParametreAlerte.findOne({ typeBac: 'global', actif: true }).lean(),
  ]);

  const active = specific || globalParam;
  return {
    seuilAvertissement: active?.seuilAvertissement ?? 75,
    seuilCritique: active?.seuilCritique ?? 90,
    sourceType: active?.typeBac || 'default',
  };
};

/**
 * Moteur d'alertes automatique :
 * - Évalue le niveau de remplissage d'un bac par rapport aux seuils configurés.
 * - Évite les doublons si une alerte active existe déjà au même niveau ou supérieur.
 * - Escalade une alerte 'avertissement' en 'critique' si le seuil critique est franchi.
 * - Génère des notifications persistantes pour SUPERVISEUR et ADMINISTRATEUR.
 */
const evaluateBacFillAlert = async (bac, niveau) => {
  const thresholds = await resolveThresholdsForBac(bac.type);

  if (niveau < thresholds.seuilAvertissement) {
    return { action: 'none', alerte: null, thresholds };
  }

  const isCritical = niveau >= thresholds.seuilCritique;
  const targetNiveau = isCritical ? 'critique' : 'avertissement';
  const targetType = isCritical ? 'debordement' : 'remplissage_eleve';
  const message = isCritical
    ? `Bac ${bac.code} en état critique (${niveau}% >= seuil ${thresholds.seuilCritique}%). Collecte urgente requise.`
    : `Bac ${bac.code} à niveau élevé (${niveau}% >= seuil ${thresholds.seuilAvertissement}%).`;

  const existing = await Alerte.findOne({
    bacId: bac._id,
    type: { $in: ['remplissage_eleve', 'debordement'] },
    statut: { $in: ACTIVE_ALERTE_STATUTS },
  });

  if (existing) {
    // Escalade avertissement -> critique
    if (existing.niveau === 'avertissement' && targetNiveau === 'critique') {
      existing.niveau = 'critique';
      existing.type = 'debordement';
      existing.message = message;
      existing.dateDeclenchement = new Date();
      await existing.save();

      await notificationService.notifyRoles([ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR], {
        type: 'alerte',
        titre: `Escalade alerte critique — Bac ${bac.code}`,
        message,
        lienRessource: '/alertes',
      });

      return { action: 'escalated', alerte: existing, thresholds };
    }

    // Déduplication : ne pas créer de doublon
    existing.message = message;
    await existing.save();
    return { action: 'deduplicated', alerte: existing, thresholds };
  }

  const alerte = await Alerte.create({
    type: targetType,
    niveau: targetNiveau,
    message,
    bacId: bac._id,
    pointCollecteId: bac.pointCollecteId?._id || bac.pointCollecteId,
    statut: 'ouverte',
    dateDeclenchement: new Date(),
  });

  await notificationService.notifyRoles([ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR], {
    type: 'alerte',
    titre: isCritical
      ? `Alerte critique — Bac ${bac.code} (${niveau}%)`
      : `Avertissement remplissage — Bac ${bac.code} (${niveau}%)`,
    message,
    lienRessource: '/alertes',
  });

  return { action: 'created', alerte, thresholds };
};

const autoCloseBacFillAlerts = async (bacIds = [], commentaire = 'Clôturée automatiquement suite collecte confirmée (RG05)') => {
  if (!Array.isArray(bacIds) || bacIds.length === 0) return { modifiedCount: 0 };
  const result = await Alerte.updateMany(
    {
      bacId: { $in: bacIds },
      type: { $in: ['remplissage_eleve', 'debordement'] },
      statut: { $in: ACTIVE_ALERTE_STATUTS },
    },
    {
      $set: {
        statut: 'cloturee',
        dateCloture: new Date(),
        commentaireResolution: commentaire,
      },
    }
  );
  return { modifiedCount: result.modifiedCount || 0 };
};

const listAlertes = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.statut) filter.statut = String(query.statut).trim().toLowerCase();
  if (query.niveau) filter.niveau = String(query.niveau).trim().toLowerCase();
  if (query.type) filter.type = String(query.type).trim().toLowerCase();
  if (query.bacId) {
    assertValidObjectId(query.bacId, 'Identifiant bac');
    filter.bacId = query.bacId;
  }

  const [alertes, total] = await Promise.all([
    Alerte.find(filter)
      .populate('bacId', 'code type niveauRemplissage etat')
      .populate('pointCollecteId', 'code nom adresse')
      .populate('tourneeId', 'code statut')
      .populate('camionId', 'immatriculation')
      .populate('priseEnChargePar', 'nom prenom email')
      .sort({ dateDeclenchement: -1 })
      .skip(skip)
      .limit(limit),
    Alerte.countDocuments(filter),
  ]);

  return {
    alertes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const updateAlerteStatut = async (alerteId, payload = {}, requester) => {
  assertValidObjectId(alerteId, 'Identifiant alerte');

  const alerte = await Alerte.findById(alerteId);
  if (!alerte) {
    throw new AppError('Alerte introuvable.', 404);
  }

  const nextStatut = payload.statut ? String(payload.statut).trim().toLowerCase() : null;
  if (!nextStatut || !['ouverte', 'prise_en_charge', 'cloturee'].includes(nextStatut)) {
    throw new AppError('Statut d’alerte invalide (ouverte, prise_en_charge, cloturee).', 400);
  }

  if (alerte.statut === 'cloturee' && nextStatut !== 'cloturee') {
    throw new AppError('Une alerte clôturée ne peut pas être réouverte.', 409);
  }

  alerte.statut = nextStatut;
  if (nextStatut === 'prise_en_charge') {
    alerte.priseEnChargePar = requester.id;
  }
  if (nextStatut === 'cloturee') {
    if (!alerte.priseEnChargePar) alerte.priseEnChargePar = requester.id;
    alerte.dateCloture = new Date();
  }
  if (payload.commentaireResolution !== undefined) {
    alerte.commentaireResolution = String(payload.commentaireResolution).trim();
  }

  await alerte.save();
  await alerte.populate([
    { path: 'bacId', select: 'code type niveauRemplissage etat' },
    { path: 'pointCollecteId', select: 'code nom adresse' },
    { path: 'priseEnChargePar', select: 'nom prenom email' },
  ]);

  return alerte;
};

module.exports = {
  listAlertParams,
  upsertAlertParam,
  resolveThresholdsForBac,
  evaluateBacFillAlert,
  autoCloseBacFillAlerts,
  listAlertes,
  updateAlerteStatut,
};
