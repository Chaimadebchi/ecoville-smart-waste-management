const fs = require('fs');
const path = require('path');
const Role = require('../models/Role');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES, ROLE_LIST, USER_STATUS_LIST } = require('../constants/roles');
const { assertValidObjectId, parsePagination } = require('../utils/validation');
const { AVATAR_UPLOAD_DIR } = require('../middleware/upload.middleware');
const { signAccessToken } = require('../utils/token');
const { formatUserResponse } = require('./auth.service');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const deleteAvatarFileSafe = (filename) => {
  if (!filename) return;
  const safeName = path.basename(String(filename));
  const fullPath = path.join(AVATAR_UPLOAD_DIR, safeName);
  fs.unlink(fullPath, () => {});
};

const createInternalUser = async (payload) => {
  const { nom, prenom, email, motDePasse, telephone, adresse, role, profilAgent } = payload || {};

  if (!nom || !prenom || !email || !motDePasse || !role) {
    throw new AppError(
      'Les champs nom, prenom, email, motDePasse et role sont obligatoires.',
      400
    );
  }

  const normalizedRole = String(role).trim().toUpperCase();
  if (!ROLE_LIST.includes(normalizedRole)) {
    throw new AppError(`Rôle invalide : ${role}`, 400);
  }

  if (String(motDePasse).length < 8) {
    throw new AppError('Le mot de passe doit contenir au moins 8 caractères.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError('Cette adresse email est déjà utilisée.', 409);
  }

  const roleDoc = await Role.findOne({ code: normalizedRole });
  if (!roleDoc) {
    throw new AppError(`Rôle ${normalizedRole} introuvable dans la base.`, 500);
  }

  const user = await User.create({
    nom: String(nom).trim(),
    prenom: String(prenom).trim(),
    email: normalizedEmail,
    motDePasse: String(motDePasse),
    telephone: telephone ? String(telephone).trim() : '',
    adresse: adresse ? String(adresse).trim() : '',
    roleId: roleDoc._id,
    ...(normalizedRole === ROLES.AGENT_COLLECTE && profilAgent ? { profilAgent } : {}),
  });

  await user.populate('roleId', 'code nom');
  return formatUserResponse(user);
};

const listUsers = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.statut) {
    const statut = String(query.statut).trim().toUpperCase();
    if (!USER_STATUS_LIST.includes(statut)) {
      throw new AppError(`Statut utilisateur invalide : ${query.statut}`, 400);
    }
    filter.statut = statut;
  }

  if (query.role) {
    const roleCode = String(query.role).trim().toUpperCase();
    if (!ROLE_LIST.includes(roleCode)) {
      throw new AppError(`Rôle invalide : ${query.role}`, 400);
    }
    const roleDoc = await Role.findOne({ code: roleCode }).lean();
    if (!roleDoc) {
      return { users: [], pagination: { page, limit, total: 0, totalPages: 0 } };
    }
    filter.roleId = roleDoc._id;
  }

  if (query.search && String(query.search).trim()) {
    const escaped = String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ nom: regex }, { prenom: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .populate('roleId', 'code nom')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map(formatUserResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getUserById = async (userId, requester) => {
  assertValidObjectId(userId, 'Identifiant utilisateur');

  const isPrivileged =
    requester.role === ROLES.ADMINISTRATEUR || requester.role === ROLES.SUPERVISEUR;

  if (!isPrivileged && requester.id !== userId) {
    throw new AppError("Accès refusé : vous ne pouvez consulter que votre propre profil.", 403);
  }

  const user = await User.findById(userId).populate('roleId', 'code nom');
  if (!user) {
    throw new AppError('Utilisateur introuvable.', 404);
  }

  return formatUserResponse(user);
};

const sanitizeProfilAgent = (raw = {}) => {
  if (!raw || typeof raw !== 'object') return {};
  const clean = {};
  if (raw.matricule !== undefined) clean.matricule = String(raw.matricule).trim();
  if (raw.disponible !== undefined) clean.disponible = Boolean(raw.disponible);
  return clean;
};

const updateUser = async (userId, payload = {}) => {
  assertValidObjectId(userId, 'Identifiant utilisateur');

  const user = await User.findById(userId).populate('roleId', 'code nom');
  if (!user) {
    throw new AppError('Utilisateur introuvable.', 404);
  }

  const allowedFields = ['nom', 'prenom', 'telephone', 'adresse'];
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      user[field] = String(payload[field]).trim();
    }
  }

  if (payload.profilAgent !== undefined && user.roleId?.code === ROLES.AGENT_COLLECTE) {
    const cleanProfil = sanitizeProfilAgent(payload.profilAgent);
    user.profilAgent = {
      ...(user.profilAgent?.toObject ? user.profilAgent.toObject() : user.profilAgent || {}),
      ...cleanProfil,
    };
  }

  await user.save();
  await user.populate('roleId', 'code nom');
  return formatUserResponse(user);
};

const updateUserStatus = async (userId, statut, requesterId) => {
  assertValidObjectId(userId, 'Identifiant utilisateur');

  if (!statut) {
    throw new AppError('Le champ statut est obligatoire.', 400);
  }

  const normalizedStatus = String(statut).trim().toUpperCase();
  if (!USER_STATUS_LIST.includes(normalizedStatus)) {
    throw new AppError(`Statut utilisateur invalide : ${statut}`, 400);
  }

  if (userId === requesterId && normalizedStatus !== 'ACTIF') {
    throw new AppError(
      'Vous ne pouvez pas désactiver ou suspendre votre propre compte administrateur.',
      400
    );
  }

  const user = await User.findById(userId).populate('roleId', 'code nom');
  if (!user) {
    throw new AppError('Utilisateur introuvable.', 404);
  }

  user.statut = normalizedStatus;
  await user.save();
  return formatUserResponse(user);
};

const updateUserRole = async (userId, roleCode, requesterId) => {
  assertValidObjectId(userId, 'Identifiant utilisateur');

  if (!roleCode) {
    throw new AppError('Le champ role est obligatoire.', 400);
  }

  const normalizedRole = String(roleCode).trim().toUpperCase();
  if (!ROLE_LIST.includes(normalizedRole)) {
    throw new AppError(`Rôle invalide : ${roleCode}`, 400);
  }

  if (userId === requesterId && normalizedRole !== ROLES.ADMINISTRATEUR) {
    throw new AppError(
      'Vous ne pouvez pas retirer votre propre rôle ADMINISTRATEUR.',
      400
    );
  }

  const [user, roleDoc] = await Promise.all([
    User.findById(userId),
    Role.findOne({ code: normalizedRole }),
  ]);

  if (!user) {
    throw new AppError('Utilisateur introuvable.', 404);
  }
  if (!roleDoc) {
    throw new AppError(`Rôle ${normalizedRole} introuvable dans la base.`, 500);
  }

  user.roleId = roleDoc._id;
  await user.save();
  await user.populate('roleId', 'code nom');
  return formatUserResponse(user);
};

const getMyProfile = async (userId) => {
  const user = await User.findById(userId).populate('roleId', 'code nom');
  if (!user) throw new AppError('Utilisateur introuvable.', 404);
  return formatUserResponse(user);
};

const updateMyProfile = async (userId, payload = {}) => {
  // Sécurité : rejeter explicitement toute tentative de modification de rôle ou de statut
  if (
    payload.role !== undefined ||
    payload.roleId !== undefined ||
    payload.statut !== undefined ||
    payload.permissions !== undefined
  ) {
    throw new AppError(
      'Modification interdite : vous ne pouvez pas modifier votre rôle ou votre statut depuis votre profil personnel.',
      403
    );
  }

  const user = await User.findById(userId).populate('roleId', 'code nom');
  if (!user) throw new AppError('Utilisateur introuvable.', 404);

  if (payload.nom !== undefined) {
    const nom = String(payload.nom).trim();
    if (nom.length < 2 || nom.length > 80) {
      throw new AppError('Le nom doit contenir entre 2 et 80 caractères.', 400);
    }
    user.nom = nom;
  }

  if (payload.prenom !== undefined) {
    const prenom = String(payload.prenom).trim();
    if (prenom.length < 2 || prenom.length > 80) {
      throw new AppError('Le prénom doit contenir entre 2 et 80 caractères.', 400);
    }
    user.prenom = prenom;
  }

  if (payload.telephone !== undefined) {
    user.telephone = String(payload.telephone).trim();
  }

  if (payload.adresse !== undefined) {
    user.adresse = String(payload.adresse).trim();
  }

  if (payload.email !== undefined) {
    const normalizedEmail = String(payload.email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      throw new AppError("Le format de l'adresse email est invalide.", 400);
    }
    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } }).lean();
      if (existing) {
        throw new AppError('Cette adresse email est déjà utilisée par un autre compte.', 409);
      }
      user.email = normalizedEmail;
    }
  }

  await user.save();
  await user.populate('roleId', 'code nom');
  return formatUserResponse(user);
};

const changeMyPassword = async (userId, payload = {}) => {
  const { currentPassword, newPassword, confirmNewPassword } = payload;

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    throw new AppError(
      'Les champs mot de passe actuel, nouveau mot de passe et confirmation sont obligatoires.',
      400
    );
  }

  if (String(newPassword).length < 8) {
    throw new AppError('Le nouveau mot de passe doit contenir au moins 8 caractères.', 400);
  }

  if (String(newPassword) !== String(confirmNewPassword)) {
    throw new AppError('La confirmation ne correspond pas au nouveau mot de passe.', 400);
  }

  if (String(currentPassword) === String(newPassword)) {
    throw new AppError("Le nouveau mot de passe doit être différent de l'actuel.", 400);
  }

  const user = await User.findById(userId).select('+motDePasse').populate('roleId', 'code nom');
  if (!user) throw new AppError('Utilisateur introuvable.', 404);

  const isValid = await user.comparePassword(String(currentPassword));
  if (!isValid) {
    throw new AppError('Le mot de passe actuel est incorrect.', 401);
  }

  user.motDePasse = String(newPassword);
  user.passwordChangedAt = new Date();
  await user.save();

  const token = signAccessToken({
    sub: user._id.toString(),
    role: user.roleId?.code,
  });

  return {
    token,
    user: formatUserResponse(user),
  };
};

const updateMyAvatar = async (userId, file) => {
  if (!file) {
    throw new AppError('Veuillez fournir une image valide (JPEG, PNG ou WebP, max 2 Mo).', 400);
  }

  const user = await User.findById(userId).populate('roleId', 'code nom');
  if (!user) {
    deleteAvatarFileSafe(file.filename);
    throw new AppError('Utilisateur introuvable.', 404);
  }

  const previousFilename = user.avatar?.filename;
  user.avatar = {
    filename: file.filename,
    originalName: file.originalname || file.filename,
    mimeType: file.mimetype,
    size: file.size,
    updatedAt: new Date(),
  };
  await user.save();

  if (previousFilename && previousFilename !== file.filename) {
    deleteAvatarFileSafe(previousFilename);
  }

  return formatUserResponse(user);
};

const getMyAvatarFile = async (userId) => {
  const user = await User.findById(userId).select('avatar').lean();
  if (!user || !user.avatar?.filename) {
    throw new AppError('Aucune photo de profil enregistrée.', 404);
  }

  const safeName = path.basename(user.avatar.filename);
  const filePath = path.join(AVATAR_UPLOAD_DIR, safeName);
  if (!fs.existsSync(filePath)) {
    throw new AppError('Fichier photo de profil introuvable.', 404);
  }

  return {
    filePath,
    mimeType: user.avatar.mimeType || 'image/jpeg',
  };
};

const deleteMyAvatar = async (userId) => {
  const user = await User.findById(userId).populate('roleId', 'code nom');
  if (!user) throw new AppError('Utilisateur introuvable.', 404);

  const previousFilename = user.avatar?.filename;
  user.avatar = {
    filename: '',
    originalName: '',
    mimeType: '',
    size: 0,
    updatedAt: null,
  };
  await user.save();

  if (previousFilename) {
    deleteAvatarFileSafe(previousFilename);
  }

  return formatUserResponse(user);
};

module.exports = {
  createInternalUser,
  listUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  updateUserRole,
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
  updateMyAvatar,
  getMyAvatarFile,
  deleteMyAvatar,
};
