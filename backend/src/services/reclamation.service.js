const fs = require('fs');
const path = require('path');
const Reclamation = require('../models/Reclamation');
const Zone = require('../models/Zone');
const PointCollecte = require('../models/PointCollecte');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES, USER_STATUSES } = require('../constants/roles');
const { assertValidObjectId, parsePagination } = require('../utils/validation');
const { RECLAMATION_UPLOAD_DIR } = require('../middleware/upload.middleware');
const notificationService = require('./notification.service');

const cleanupUploadedFiles = (files = []) => {
  if (!Array.isArray(files)) return;
  files.forEach((f) => {
    if (f?.path) {
      fs.unlink(f.path, () => {});
    }
  });
};

// Matrice officielle des transitions autorisées (RG06)
const ALLOWED_TRANSITIONS = Object.freeze({
  deposee: ['en_cours', 'rejetee'],
  en_cours: ['resolue', 'rejetee'],
  resolue: ['cloturee', 'en_cours'],
  rejetee: ['cloturee'],
  cloturee: [],
});

const generateReference = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `REC-${datePart}-${randPart}`;
};

const populateReclamationQuery = (query) =>
  query
    .populate('citoyenId', 'nom prenom email telephone')
    .populate('zoneId', 'code nom')
    .populate('pointCollecteId', 'code nom adresse')
    .populate('superviseurId', 'nom prenom email')
    .populate('agentId', 'nom prenom email')
    .populate('historique.auteurId', 'nom prenom email');

const assertReclamationAccess = (reclamation, requester) => {
  if (requester.role === ROLES.SUPERVISEUR || requester.role === ROLES.ADMINISTRATEUR) {
    return;
  }
  if (requester.role === ROLES.CITOYEN) {
    const ownerId = reclamation.citoyenId?._id
      ? reclamation.citoyenId._id.toString()
      : reclamation.citoyenId?.toString();
    if (ownerId !== requester.id) {
      throw new AppError("Accès refusé : vous ne pouvez consulter que vos propres réclamations.", 403);
    }
    return;
  }
  if (requester.role === ROLES.AGENT_COLLECTE) {
    const assignedId = reclamation.agentId?._id
      ? reclamation.agentId._id.toString()
      : reclamation.agentId?.toString();
    if (assignedId !== requester.id) {
      throw new AppError("Accès refusé : cette réclamation ne vous est pas assignée.", 403);
    }
  }
};

const listReclamations = async (query = {}, requester) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  // Isolation stricte par rôle
  if (requester.role === ROLES.CITOYEN) {
    filter.citoyenId = requester.id;
  } else if (requester.role === ROLES.AGENT_COLLECTE) {
    filter.agentId = requester.id;
  }

  if (query.statut) filter.statut = String(query.statut).trim().toLowerCase();
  if (query.priorite) filter.priorite = String(query.priorite).trim().toLowerCase();
  if (query.categorie) filter.categorie = String(query.categorie).trim().toLowerCase();
  if (query.zoneId) {
    assertValidObjectId(query.zoneId, 'Identifiant zone');
    filter.zoneId = query.zoneId;
  }
  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ reference: regex }, { objet: regex }, { description: regex }];
  }

  const [reclamations, total] = await Promise.all([
    populateReclamationQuery(
      Reclamation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
    ),
    Reclamation.countDocuments(filter),
  ]);

  return {
    reclamations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getReclamationById = async (reclamationId, requester) => {
  assertValidObjectId(reclamationId, 'Identifiant réclamation');

  const reclamation = await populateReclamationQuery(Reclamation.findById(reclamationId));
  if (!reclamation) {
    throw new AppError('Réclamation introuvable.', 404);
  }
  assertReclamationAccess(reclamation, requester);
  return reclamation;
};

const createReclamation = async (payload = {}, requester, uploadedFiles = []) => {
  const { objet, description, categorie = 'autre', zoneId, pointCollecteId } = payload;

  try {
    if (!objet || !description) {
      throw new AppError("Les champs objet et description sont obligatoires.", 400);
    }

    let resolvedZoneId = zoneId || undefined;
    if (pointCollecteId) {
      assertValidObjectId(pointCollecteId, 'Identifiant point de collecte');
      const pt = await PointCollecte.findById(pointCollecteId).lean();
      if (!pt) throw new AppError('Point de collecte introuvable.', 404);
      if (!resolvedZoneId) resolvedZoneId = pt.zoneId;
    }

    if (resolvedZoneId) {
      assertValidObjectId(resolvedZoneId, 'Identifiant zone');
      const zone = await Zone.findById(resolvedZoneId).lean();
      if (!zone) throw new AppError('Zone introuvable.', 404);
    }

    const photos = (uploadedFiles || []).map((file) => ({
      filename: file.filename,
      originalName: file.originalname || file.filename,
      mimeType: file.mimetype,
      size: file.size,
      uploadedAt: new Date(),
    }));

    // Toujours forcer citoyenId depuis le JWT (jamais depuis le corps de la requête)
    const reclamation = await Reclamation.create({
      reference: generateReference(),
      citoyenId: requester.id,
      ...(resolvedZoneId ? { zoneId: resolvedZoneId } : {}),
      ...(pointCollecteId ? { pointCollecteId } : {}),
      objet: String(objet).trim(),
      description: String(description).trim(),
      categorie: String(categorie).trim().toLowerCase(),
      priorite: 'normale',
      statut: 'deposee',
      photos,
      historique: [
        {
          date: new Date(),
          ancienStatut: null,
          nouveauStatut: 'deposee',
          commentaire:
            photos.length > 0
              ? `Réclamation déposée par le citoyen avec ${photos.length} photo(s).`
              : 'Réclamation déposée par le citoyen.',
          auteurId: requester.id,
        },
      ],
    });

    await notificationService.notifyRoles([ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR], {
      type: 'reclamation',
      titre: `Nouvelle réclamation ${reclamation.reference}`,
      message: `${requester.prenom} ${requester.nom} a signalé : ${reclamation.objet}`,
      lienRessource: '/reclamations',
    });

    return populateReclamationQuery(Reclamation.findById(reclamation._id));
  } catch (err) {
    cleanupUploadedFiles(uploadedFiles);
    throw err;
  }
};

const getReclamationPhotoFile = async (reclamationId, filename, requester) => {
  const reclamation = await getReclamationById(reclamationId, requester);
  const safeName = path.basename(String(filename || ''));
  const photo = (reclamation.photos || []).find((p) => p.filename === safeName);
  if (!photo) {
    throw new AppError('Photo introuvable pour cette réclamation.', 404);
  }

  const filePath = path.join(RECLAMATION_UPLOAD_DIR, safeName);
  if (!fs.existsSync(filePath)) {
    throw new AppError('Fichier image introuvable sur le serveur.', 404);
  }

  return {
    filePath,
    mimeType: photo.mimeType,
    originalName: photo.originalName || safeName,
  };
};

const updateReclamationWorkflow = async (reclamationId, payload = {}, requester) => {
  assertValidObjectId(reclamationId, 'Identifiant réclamation');

  const reclamation = await Reclamation.findById(reclamationId);
  if (!reclamation) {
    throw new AppError('Réclamation introuvable.', 404);
  }

  const prevStatut = reclamation.statut;
  const nextStatut = payload.statut ? String(payload.statut).trim().toLowerCase() : prevStatut;

  if (nextStatut !== prevStatut) {
    const allowed = ALLOWED_TRANSITIONS[prevStatut] || [];
    if (!allowed.includes(nextStatut)) {
      throw new AppError(
        `Transition RG06 interdite : impossible de passer de "${prevStatut}" à "${nextStatut}". Transitions autorisées : ${allowed.join(', ') || 'aucune (statut final)'}.`,
        409
      );
    }
    reclamation.statut = nextStatut;
  }

  if (payload.priorite !== undefined) {
    reclamation.priorite = String(payload.priorite).trim().toLowerCase();
  }

  reclamation.superviseurId = requester.id;

  let assignedAgentChanged = false;
  if (payload.agentId !== undefined && payload.agentId !== '') {
    assertValidObjectId(payload.agentId, 'Identifiant agent');
    const agent = await User.findById(payload.agentId).populate('roleId', 'code');
    if (!agent || agent.statut !== USER_STATUSES.ACTIF || agent.roleId?.code !== ROLES.AGENT_COLLECTE) {
      throw new AppError("L'agent assigné doit être un compte AGENT_COLLECTE actif.", 400);
    }
    if (reclamation.agentId?.toString() !== agent._id.toString()) {
      assignedAgentChanged = true;
    }
    reclamation.agentId = agent._id;
  }

  const commentaire = payload.commentaire ? String(payload.commentaire).trim() : '';
  if (nextStatut !== prevStatut || commentaire || assignedAgentChanged) {
    reclamation.historique.push({
      date: new Date(),
      ancienStatut: prevStatut,
      nouveauStatut: reclamation.statut,
      commentaire:
        commentaire ||
        (assignedAgentChanged
          ? 'Réclamation assignée à un agent de collecte.'
          : `Changement de statut : ${prevStatut} → ${reclamation.statut}`),
      auteurId: requester.id,
    });
  }

  await reclamation.save();

  // Notifier le citoyen propriétaire
  if (nextStatut !== prevStatut) {
    await notificationService.createNotification({
      destinataireId: reclamation.citoyenId,
      type: 'reclamation',
      titre: `Mise à jour réclamation ${reclamation.reference}`,
      message: `Votre réclamation "${reclamation.objet}" est passée au statut : ${reclamation.statut}.${commentaire ? ` Note : ${commentaire}` : ''}`,
      lienRessource: '/reclamations',
    });
  }

  // Notifier l'agent nouvellement assigné
  if (assignedAgentChanged && reclamation.agentId) {
    await notificationService.createNotification({
      destinataireId: reclamation.agentId,
      type: 'reclamation',
      titre: `Réclamation assignée ${reclamation.reference}`,
      message: `Vous avez été assigné au traitement de : ${reclamation.objet}`,
      lienRessource: '/reclamations',
    });
  }

  return populateReclamationQuery(Reclamation.findById(reclamation._id));
};

module.exports = {
  ALLOWED_TRANSITIONS,
  listReclamations,
  getReclamationById,
  createReclamation,
  getReclamationPhotoFile,
  updateReclamationWorkflow,
};
