const Tournee = require('../models/Tournee');
const Zone = require('../models/Zone');
const Camion = require('../models/Camion');
const Maintenance = require('../models/Maintenance');
const PointCollecte = require('../models/PointCollecte');
const Bac = require('../models/Bac');
const Releve = require('../models/Releve');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES, USER_STATUSES } = require('../constants/roles');
const { assertValidObjectId, parsePagination } = require('../utils/validation');
const alerteService = require('./alerte.service');

const ACTIVE_TOURNEE_STATUTS = ['planifiee', 'en_cours'];

const populateTourneeQuery = (query) =>
  query
    .populate('zoneId', 'code nom')
    .populate('camionId', 'immatriculation capaciteKg etat')
    .populate('agentIds', 'nom prenom email profilAgent')
    .populate('superviseurId', 'nom prenom email')
    .populate('etapes.pointCollecteId', 'code nom adresse localisation');

const assertAgentAccess = (tournee, requester) => {
  if (requester.role !== ROLES.AGENT_COLLECTE) return;
  const isAssigned = (tournee.agentIds || []).some(
    (a) => (a._id ? a._id.toString() : a.toString()) === requester.id
  );
  if (!isAssigned) {
    throw new AppError("Accès refusé : cette tournée ne vous est pas affectée.", 403);
  }
};

const validateTourneeResources = async ({
  zoneId,
  camionId,
  agentIds,
  heureDebutPrevue,
  heureFinPrevue,
  etapes,
  excludeTourneeId = null,
}) => {
  assertValidObjectId(zoneId, 'Identifiant zone');
  assertValidObjectId(camionId, 'Identifiant camion');

  const debut = new Date(heureDebutPrevue);
  const fin = new Date(heureFinPrevue);
  if (Number.isNaN(debut.getTime()) || Number.isNaN(fin.getTime()) || fin <= debut) {
    throw new AppError("L'heure de fin prévue doit être strictement postérieure au début.", 400);
  }

  const [zone, camion] = await Promise.all([
    Zone.findById(zoneId).lean(),
    Camion.findById(camionId).lean(),
  ]);

  if (!zone) throw new AppError('Zone introuvable.', 404);
  if (!zone.actif) throw new AppError('La zone sélectionnée est inactive.', 400);
  if (!camion) throw new AppError('Camion introuvable.', 404);

  // RG02 : Un camion en maintenance ou hors service ne peut pas être affecté
  if (camion.etat === 'en_maintenance' || camion.etat === 'hors_service') {
    throw new AppError(
      `Affectation impossible (RG02) : le camion ${camion.immatriculation} est actuellement ${camion.etat}.`,
      409
    );
  }

  const overlappingMaint = await Maintenance.exists({
    camionId,
    statut: { $in: ['planifiee', 'en_cours'] },
    dateDebut: { $lt: fin },
    $or: [{ dateFinPrevue: { $gt: debut } }, { dateFinPrevue: null }],
  });
  if (overlappingMaint) {
    throw new AppError(
      'Affectation impossible (RG02) : une maintenance est planifiée ou en cours sur ce créneau.',
      409
    );
  }

  if (!Array.isArray(agentIds) || agentIds.length === 0) {
    throw new AppError('Au moins un agent de collecte doit être affecté.', 400);
  }
  const uniqueAgentIds = [...new Set(agentIds.map((id) => String(id)))];
  uniqueAgentIds.forEach((id) => assertValidObjectId(id, 'Identifiant agent'));

  const agents = await User.find({ _id: { $in: uniqueAgentIds } }).populate('roleId', 'code');
  if (agents.length !== uniqueAgentIds.length) {
    throw new AppError('Un ou plusieurs agents affectés sont introuvables.', 404);
  }
  for (const agent of agents) {
    if (agent.statut !== USER_STATUSES.ACTIF) {
      throw new AppError(`L'agent ${agent.prenom} ${agent.nom} n'est pas actif.`, 400);
    }
    if (agent.roleId?.code !== ROLES.AGENT_COLLECTE) {
      throw new AppError(
        `L'utilisateur ${agent.prenom} ${agent.nom} n'a pas le rôle AGENT_COLLECTE.`,
        400
      );
    }
    if (agent.profilAgent && agent.profilAgent.disponible === false) {
      throw new AppError(
        `L'agent ${agent.prenom} ${agent.nom} est actuellement indisponible.`,
        400
      );
    }
  }

  // RG01 : Non-chevauchement des tournées pour le camion et les agents
  const overlapFilter = {
    statut: { $in: ACTIVE_TOURNEE_STATUTS },
    heureDebutPrevue: { $lt: fin },
    heureFinPrevue: { $gt: debut },
    ...(excludeTourneeId ? { _id: { $ne: excludeTourneeId } } : {}),
  };

  const [camionConflict, agentConflict] = await Promise.all([
    Tournee.exists({ ...overlapFilter, camionId }),
    Tournee.exists({ ...overlapFilter, agentIds: { $in: uniqueAgentIds } }),
  ]);

  if (camionConflict) {
    throw new AppError(
      'Conflit de planification (RG01) : ce camion est déjà affecté à une tournée sur ce créneau.',
      409
    );
  }
  if (agentConflict) {
    throw new AppError(
      'Conflit de planification (RG01) : un des agents est déjà affecté à une tournée sur ce créneau.',
      409
    );
  }

  let normalizedEtapes = [];
  if (Array.isArray(etapes) && etapes.length > 0) {
    const pointIds = etapes.map((e) => {
      assertValidObjectId(e.pointCollecteId, 'Identifiant point de collecte');
      return String(e.pointCollecteId);
    });
    const uniquePointIds = [...new Set(pointIds)];
    if (uniquePointIds.length !== pointIds.length) {
      throw new AppError(
        'Les étapes de la tournée ne peuvent pas contenir le même point de collecte en doublon.',
        400
      );
    }
    const existingPointsCount = await PointCollecte.countDocuments({
      _id: { $in: uniquePointIds },
    });
    if (existingPointsCount !== uniquePointIds.length) {
      throw new AppError("Un ou plusieurs points de collecte des étapes sont introuvables.", 404);
    }

    normalizedEtapes = etapes
      .map((e, idx) => ({
        ordre: e.ordre !== undefined ? Number(e.ordre) : idx + 1,
        pointCollecteId: e.pointCollecteId,
        commentaire: e.commentaire ? String(e.commentaire).trim() : '',
      }))
      .sort((a, b) => a.ordre - b.ordre);
  }

  return { camion, uniqueAgentIds, debut, fin, normalizedEtapes };
};

const listTournees = async (query = {}, requester) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (requester.role === ROLES.AGENT_COLLECTE) {
    filter.agentIds = requester.id;
  } else if (query.agentId) {
    assertValidObjectId(query.agentId, 'Identifiant agent');
    filter.agentIds = query.agentId;
  }

  if (query.statut) filter.statut = String(query.statut).trim().toLowerCase();
  if (query.zoneId) {
    assertValidObjectId(query.zoneId, 'Identifiant zone');
    filter.zoneId = query.zoneId;
  }
  if (query.camionId) {
    assertValidObjectId(query.camionId, 'Identifiant camion');
    filter.camionId = query.camionId;
  }

  if (query.date) {
    const dayStart = new Date(query.date);
    if (!Number.isNaN(dayStart.getTime())) {
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);
      filter.datePlanifiee = { $gte: dayStart, $lte: dayEnd };
    }
  }

  const [tournees, total] = await Promise.all([
    populateTourneeQuery(
      Tournee.find(filter).sort({ datePlanifiee: -1, heureDebutPrevue: 1 }).skip(skip).limit(limit)
    ),
    Tournee.countDocuments(filter),
  ]);

  return {
    tournees,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getTourneeById = async (tourneeId, requester) => {
  assertValidObjectId(tourneeId, 'Identifiant tournée');

  const tournee = await populateTourneeQuery(Tournee.findById(tourneeId));
  if (!tournee) {
    throw new AppError('Tournée introuvable.', 404);
  }

  assertAgentAccess(tournee, requester);
  return tournee;
};

const createTournee = async (payload = {}, superviseurId) => {
  const {
    code,
    datePlanifiee,
    periode,
    heureDebutPrevue,
    heureFinPrevue,
    zoneId,
    camionId,
    agentIds,
    chargeEstimeeKg = 0,
    etapes = [],
  } = payload;

  if (!code || !datePlanifiee || !periode || !heureDebutPrevue || !heureFinPrevue || !zoneId || !camionId) {
    throw new AppError(
      'Les champs code, datePlanifiee, periode, heureDebutPrevue, heureFinPrevue, zoneId et camionId sont obligatoires.',
      400
    );
  }

  const { camion, uniqueAgentIds, debut, fin, normalizedEtapes } = await validateTourneeResources({
    zoneId,
    camionId,
    agentIds,
    heureDebutPrevue,
    heureFinPrevue,
    etapes,
  });

  const estimated = Number(chargeEstimeeKg) || 0;
  // RG03 : Détection dépassement de capacité
  const alerteDepassementCapacite = estimated > camion.capaciteKg;

  const tournee = await Tournee.create({
    code: String(code).trim().toUpperCase(),
    datePlanifiee: new Date(datePlanifiee),
    periode: String(periode).trim().toLowerCase(),
    heureDebutPrevue: debut,
    heureFinPrevue: fin,
    zoneId,
    camionId,
    agentIds: uniqueAgentIds,
    superviseurId,
    chargeEstimeeKg: estimated,
    alerteDepassementCapacite,
    etapes: normalizedEtapes,
  });

  return populateTourneeQuery(Tournee.findById(tournee._id));
};

const updateTournee = async (tourneeId, payload = {}) => {
  assertValidObjectId(tourneeId, 'Identifiant tournée');

  const tournee = await Tournee.findById(tourneeId);
  if (!tournee) {
    throw new AppError('Tournée introuvable.', 404);
  }

  // RG04 : Tournée terminée ou annulée non modifiable dans le flux normal
  if (tournee.statut === 'terminee' || tournee.statut === 'annulee') {
    throw new AppError(
      'Modification impossible (RG04) : une tournée terminée ou annulée est verrouillée.',
      409
    );
  }

  // Annulation autorisée uniquement si la tournée est encore planifiée
  if (payload.statut !== undefined) {
    const requestedStatut = String(payload.statut).trim().toLowerCase();
    if (requestedStatut === 'annulee') {
      if (tournee.statut !== 'planifiee') {
        throw new AppError(
          'Seule une tournée planifiée peut être annulée.',
          409
        );
      }
      tournee.statut = 'annulee';
      await tournee.save();
      return populateTourneeQuery(Tournee.findById(tournee._id));
    }
  }

  const nextZoneId = payload.zoneId ?? tournee.zoneId;
  const nextCamionId = payload.camionId ?? tournee.camionId;
  const nextAgentIds = payload.agentIds ?? tournee.agentIds;
  const nextDebut = payload.heureDebutPrevue ?? tournee.heureDebutPrevue;
  const nextFin = payload.heureFinPrevue ?? tournee.heureFinPrevue;
  const nextEtapes = payload.etapes !== undefined ? payload.etapes : tournee.etapes;

  const { camion, uniqueAgentIds, debut, fin, normalizedEtapes } = await validateTourneeResources({
    zoneId: nextZoneId,
    camionId: nextCamionId,
    agentIds: nextAgentIds,
    heureDebutPrevue: nextDebut,
    heureFinPrevue: nextFin,
    etapes: nextEtapes,
    excludeTourneeId: tournee._id,
  });

  if (payload.code !== undefined) tournee.code = String(payload.code).trim().toUpperCase();
  if (payload.datePlanifiee !== undefined) tournee.datePlanifiee = new Date(payload.datePlanifiee);
  if (payload.periode !== undefined) tournee.periode = String(payload.periode).trim().toLowerCase();
  tournee.zoneId = nextZoneId;
  tournee.camionId = nextCamionId;
  tournee.agentIds = uniqueAgentIds;
  tournee.heureDebutPrevue = debut;
  tournee.heureFinPrevue = fin;
  if (payload.etapes !== undefined) tournee.etapes = normalizedEtapes;
  if (payload.chargeEstimeeKg !== undefined) {
    tournee.chargeEstimeeKg = Number(payload.chargeEstimeeKg);
  }

  tournee.alerteDepassementCapacite =
    tournee.chargeEstimeeKg > camion.capaciteKg || tournee.chargeCollecteeKg > camion.capaciteKg;

  await tournee.save();
  return populateTourneeQuery(Tournee.findById(tournee._id));
};

const startTournee = async (tourneeId, requester) => {
  assertValidObjectId(tourneeId, 'Identifiant tournée');

  const tournee = await Tournee.findById(tourneeId);
  if (!tournee) {
    throw new AppError('Tournée introuvable.', 404);
  }
  assertAgentAccess(tournee, requester);

  if (tournee.statut !== 'planifiee') {
    throw new AppError(`Impossible de démarrer une tournée au statut ${tournee.statut}.`, 409);
  }

  const camion = await Camion.findById(tournee.camionId);
  if (!camion || camion.etat === 'en_maintenance' || camion.etat === 'hors_service') {
    throw new AppError('Démarrage impossible (RG02) : camion indisponible.', 409);
  }

  tournee.statut = 'en_cours';
  tournee.heureDebutReelle = new Date();
  await tournee.save();

  camion.etat = 'en_tournee';
  await camion.save();

  return populateTourneeQuery(Tournee.findById(tournee._id));
};

const updateEtape = async (tourneeId, etapeId, payload = {}, requester) => {
  assertValidObjectId(tourneeId, 'Identifiant tournée');
  assertValidObjectId(etapeId, 'Identifiant étape');

  const tournee = await Tournee.findById(tourneeId);
  if (!tournee) {
    throw new AppError('Tournée introuvable.', 404);
  }
  assertAgentAccess(tournee, requester);

  if (tournee.statut === 'terminee' || tournee.statut === 'annulee') {
    throw new AppError('Modification impossible (RG04) : tournée déjà clôturée.', 409);
  }
  if (tournee.statut !== 'en_cours') {
    throw new AppError(
      'La tournée doit être démarrée (en cours) avant de mettre à jour ses étapes.',
      409
    );
  }

  const etape = tournee.etapes.id(etapeId);
  if (!etape) {
    throw new AppError('Étape de tournée introuvable.', 404);
  }

  if (payload.statut !== undefined) {
    etape.statut = String(payload.statut).trim().toLowerCase();
  }
  if (payload.quantiteCollecteeKg !== undefined) {
    etape.quantiteCollecteeKg = Number(payload.quantiteCollecteeKg);
  }
  if (payload.commentaire !== undefined) {
    etape.commentaire = String(payload.commentaire).trim();
  }
  etape.heurePassage = payload.heurePassage ? new Date(payload.heurePassage) : new Date();
  etape.validePar = requester.id;

  // RG05 : Si collecte confirmée, remise à zéro des bacs opérationnels du point,
  // historisation dans Releve (source='collecte') et clôture auto des alertes remplissage
  let bacsRemisAZero = 0;
  if (etape.statut === 'collecte') {
    const operationalBacs = await Bac.find({
      pointCollecteId: etape.pointCollecteId,
      etat: 'operationnel',
    })
      .select('_id pointCollecteId')
      .lean();

    if (operationalBacs.length > 0) {
      const now = new Date();
      const bacIds = operationalBacs.map((b) => b._id);

      const resBacs = await Bac.updateMany(
        { _id: { $in: bacIds } },
        { $set: { niveauRemplissage: 0, dernierReleveAt: now } }
      );
      bacsRemisAZero = resBacs.modifiedCount || 0;

      await Releve.insertMany(
        operationalBacs.map((b) => ({
          bacId: b._id,
          pointCollecteId: b.pointCollecteId,
          niveau: 0,
          source: 'collecte',
          auteurId: requester.id,
          tourneeId: tournee._id,
          commentaire: `Collecte confirmée (tournée ${tournee.code}, RG05)`,
          dateReleve: now,
        }))
      );

      await alerteService.autoCloseBacFillAlerts(
        bacIds,
        `Clôturée automatiquement suite collecte confirmée (${tournee.code}, RG05)`
      );
    }
  }

  tournee.chargeCollecteeKg = tournee.etapes.reduce(
    (sum, item) => sum + (Number(item.quantiteCollecteeKg) || 0),
    0
  );

  const camion = await Camion.findById(tournee.camionId).lean();
  if (camion) {
    tournee.alerteDepassementCapacite =
      tournee.chargeEstimeeKg > camion.capaciteKg || tournee.chargeCollecteeKg > camion.capaciteKg;
  }

  await tournee.save();
  const populated = await populateTourneeQuery(Tournee.findById(tournee._id));
  return { tournee: populated, bacsRemisAZero };
};

const closeTournee = async (tourneeId, requester) => {
  assertValidObjectId(tourneeId, 'Identifiant tournée');

  const tournee = await Tournee.findById(tourneeId);
  if (!tournee) {
    throw new AppError('Tournée introuvable.', 404);
  }
  assertAgentAccess(tournee, requester);

  if (tournee.statut !== 'en_cours') {
    throw new AppError('Seule une tournée en cours peut être clôturée.', 409);
  }

  const hasPendingEtapes = (tournee.etapes || []).some((e) => e.statut === 'en_attente');
  if (hasPendingEtapes) {
    throw new AppError(
      'Clôture impossible : toutes les étapes doivent être traitées (collectée, ignorée ou incident) avant de terminer la tournée.',
      409
    );
  }

  tournee.statut = 'terminee';
  tournee.heureFinReelle = new Date();
  await tournee.save();

  const camion = await Camion.findById(tournee.camionId);
  if (camion && camion.etat === 'en_tournee') {
    camion.etat = 'disponible';
    await camion.save();
  }

  return populateTourneeQuery(Tournee.findById(tournee._id));
};

const addExceptionalCorrection = async (tourneeId, payload = {}, requester) => {
  assertValidObjectId(tourneeId, 'Identifiant tournée');

  const { motif, chargeCollecteeKg } = payload;
  if (!motif || !String(motif).trim()) {
    throw new AppError('Un motif est obligatoire pour toute correction exceptionnelle (RG04).', 400);
  }

  const tournee = await Tournee.findById(tourneeId);
  if (!tournee) {
    throw new AppError('Tournée introuvable.', 404);
  }

  if (chargeCollecteeKg !== undefined) {
    tournee.chargeCollecteeKg = Number(chargeCollecteeKg);
    const camion = await Camion.findById(tournee.camionId).lean();
    if (camion) {
      tournee.alerteDepassementCapacite =
        tournee.chargeEstimeeKg > camion.capaciteKg ||
        tournee.chargeCollecteeKg > camion.capaciteKg;
    }
  }

  tournee.correctionsExceptionnelles.push({
    date: new Date(),
    auteurId: requester.id,
    motif: String(motif).trim(),
  });

  await tournee.save();
  return populateTourneeQuery(Tournee.findById(tournee._id));
};

const deleteTournee = async (tourneeId) => {
  assertValidObjectId(tourneeId, 'Identifiant tournée');

  const tournee = await Tournee.findById(tourneeId);
  if (!tournee) {
    throw new AppError('Tournée introuvable.', 404);
  }

  if (tournee.statut === 'en_cours' || tournee.statut === 'terminee') {
    throw new AppError(
      'Impossible de supprimer une tournée en cours ou terminée.',
      409
    );
  }

  await Tournee.deleteOne({ _id: tournee._id });
};

module.exports = {
  listTournees,
  getTourneeById,
  createTournee,
  updateTournee,
  startTournee,
  updateEtape,
  closeTournee,
  addExceptionalCorrection,
  deleteTournee,
};
