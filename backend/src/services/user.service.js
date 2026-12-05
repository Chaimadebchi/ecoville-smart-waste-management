const Role = require('../models/Role');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES, ROLE_LIST, USER_STATUS_LIST } = require('../constants/roles');
const { assertValidObjectId, parsePagination } = require('../utils/validation');
const { formatUserResponse } = require('./auth.service');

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
    user.profilAgent = {
      ...(user.profilAgent?.toObject ? user.profilAgent.toObject() : user.profilAgent || {}),
      ...payload.profilAgent,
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

module.exports = {
  createInternalUser,
  listUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  updateUserRole,
};
