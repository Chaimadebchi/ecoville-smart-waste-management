const Maintenance = require('../models/Maintenance');
const Camion = require('../models/Camion');
const AppError = require('../utils/AppError');
const { assertValidObjectId, parsePagination } = require('../utils/validation');

const syncCamionEtatAfterMaintenance = async (camionId) => {
  const camion = await Camion.findById(camionId);
  if (!camion || camion.etat === 'hors_service' || camion.etat === 'en_tournee') {
    return;
  }

  const hasActiveMaintenance = await Maintenance.exists({
    camionId,
    statut: 'en_cours',
  });

  if (hasActiveMaintenance && camion.etat !== 'en_maintenance') {
    camion.etat = 'en_maintenance';
    await camion.save();
  } else if (!hasActiveMaintenance && camion.etat === 'en_maintenance') {
    camion.etat = 'disponible';
    await camion.save();
  }
};

const listMaintenances = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.camionId) {
    assertValidObjectId(query.camionId, 'Identifiant camion');
    filter.camionId = query.camionId;
  }
  if (query.type) filter.type = String(query.type).trim().toLowerCase();
  if (query.statut) filter.statut = String(query.statut).trim().toLowerCase();

  const [maintenances, total] = await Promise.all([
    Maintenance.find(filter)
      .populate('camionId', 'immatriculation etat capaciteKg')
      .populate('creePar', 'nom prenom email')
      .sort({ dateDebut: -1 })
      .skip(skip)
      .limit(limit),
    Maintenance.countDocuments(filter),
  ]);

  return {
    maintenances,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getMaintenanceById = async (maintenanceId) => {
  assertValidObjectId(maintenanceId, 'Identifiant maintenance');

  const maintenance = await Maintenance.findById(maintenanceId)
    .populate('camionId', 'immatriculation etat capaciteKg')
    .populate('creePar', 'nom prenom email');

  if (!maintenance) {
    throw new AppError('Maintenance introuvable.', 404);
  }
  return maintenance;
};

const createMaintenance = async (payload = {}, userId) => {
  const { camionId, type, dateDebut, dateFinPrevue, description, cout, statut } = payload;

  if (!camionId || !type || !dateDebut || !description) {
    throw new AppError(
      'Les champs camionId, type, dateDebut et description sont obligatoires.',
      400
    );
  }

  assertValidObjectId(camionId, 'Identifiant camion');
  const camion = await Camion.findById(camionId);
  if (!camion) {
    throw new AppError('Camion introuvable.', 404);
  }

  const parsedDebut = new Date(dateDebut);
  if (Number.isNaN(parsedDebut.getTime())) {
    throw new AppError('Date de début invalide.', 400);
  }

  let parsedFinPrevue;
  if (dateFinPrevue !== undefined) {
    parsedFinPrevue = new Date(dateFinPrevue);
    if (Number.isNaN(parsedFinPrevue.getTime()) || parsedFinPrevue < parsedDebut) {
      throw new AppError('La date de fin prévue doit être postérieure à la date de début.', 400);
    }
  }

  const normalizedStatut = statut ? String(statut).trim().toLowerCase() : 'planifiee';
  if (normalizedStatut === 'en_cours' && camion.etat === 'en_tournee') {
    throw new AppError(
      'Impossible de démarrer une maintenance : ce camion est actuellement en tournée.',
      409
    );
  }

  const maintenance = await Maintenance.create({
    camionId,
    type: String(type).trim().toLowerCase(),
    dateDebut: parsedDebut,
    ...(parsedFinPrevue ? { dateFinPrevue: parsedFinPrevue } : {}),
    description: String(description).trim(),
    ...(cout !== undefined ? { cout: Number(cout) } : {}),
    statut: normalizedStatut,
    creePar: userId,
  });

  await syncCamionEtatAfterMaintenance(camionId);
  await maintenance.populate('camionId', 'immatriculation etat capaciteKg');
  return maintenance;
};

const updateMaintenance = async (maintenanceId, payload = {}) => {
  assertValidObjectId(maintenanceId, 'Identifiant maintenance');

  const maintenance = await Maintenance.findById(maintenanceId);
  if (!maintenance) {
    throw new AppError('Maintenance introuvable.', 404);
  }

  if (payload.statut !== undefined) {
    const nextStatut = String(payload.statut).trim().toLowerCase();
    if (nextStatut === 'en_cours') {
      const camion = await Camion.findById(maintenance.camionId);
      if (camion?.etat === 'en_tournee') {
        throw new AppError(
          'Impossible de passer la maintenance en cours : le camion est en tournée.',
          409
        );
      }
    }
    maintenance.statut = nextStatut;
    if (nextStatut === 'terminee' && !maintenance.dateFinReelle) {
      maintenance.dateFinReelle = new Date();
    }
  }

  if (payload.type !== undefined) maintenance.type = String(payload.type).trim().toLowerCase();
  if (payload.description !== undefined) maintenance.description = String(payload.description).trim();
  if (payload.cout !== undefined) maintenance.cout = Number(payload.cout);
  if (payload.dateFinPrevue !== undefined) maintenance.dateFinPrevue = new Date(payload.dateFinPrevue);
  if (payload.dateFinReelle !== undefined) maintenance.dateFinReelle = new Date(payload.dateFinReelle);

  await maintenance.save();
  await syncCamionEtatAfterMaintenance(maintenance.camionId);
  await maintenance.populate('camionId', 'immatriculation etat capaciteKg');
  return maintenance;
};

const deleteMaintenance = async (maintenanceId) => {
  assertValidObjectId(maintenanceId, 'Identifiant maintenance');

  const maintenance = await Maintenance.findById(maintenanceId);
  if (!maintenance) {
    throw new AppError('Maintenance introuvable.', 404);
  }

  const { camionId } = maintenance;
  await Maintenance.deleteOne({ _id: maintenance._id });
  await syncCamionEtatAfterMaintenance(camionId);
};

module.exports = {
  listMaintenances,
  getMaintenanceById,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
};
