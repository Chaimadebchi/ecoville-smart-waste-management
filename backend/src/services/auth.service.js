const Role = require('../models/Role');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES, USER_STATUSES } = require('../constants/roles');
const { signAccessToken } = require('../utils/token');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const formatUserResponse = (userDoc) => {
  const roleObj = userDoc.roleId && typeof userDoc.roleId === 'object' ? userDoc.roleId : null;
  const hasAvatar = Boolean(userDoc.avatar?.filename);
  return {
    id: userDoc._id,
    nom: userDoc.nom,
    prenom: userDoc.prenom,
    email: userDoc.email,
    telephone: userDoc.telephone,
    adresse: userDoc.adresse,
    role: roleObj ? roleObj.code : undefined,
    roleNom: roleObj ? roleObj.nom : undefined,
    statut: userDoc.statut,
    hasAvatar,
    avatarUpdatedAt: hasAvatar ? userDoc.avatar.updatedAt || userDoc.updatedAt : null,
    createdAt: userDoc.createdAt,
  };
};

const registerCitizen = async (payload) => {
  const { nom, prenom, email, motDePasse, telephone, adresse, role, roleId, roleCode } = payload || {};

  // RG07 : refuser toute tentative de choisir un rôle privilégié depuis le frontend
  const requestedRole = role ?? roleCode;
  if (
    roleId !== undefined ||
    (requestedRole !== undefined && String(requestedRole).toUpperCase() !== ROLES.CITOYEN)
  ) {
    throw new AppError(
      "L'inscription publique est réservée exclusivement au rôle Citoyen.",
      403
    );
  }

  if (!nom || !prenom || !email || !motDePasse) {
    throw new AppError('Les champs nom, prenom, email et motDePasse sont obligatoires.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError("Le format de l'adresse email est invalide.", 400);
  }

  if (String(motDePasse).length < 8) {
    throw new AppError('Le mot de passe doit contenir au moins 8 caractères.', 400);
  }

  const existingUser = await User.findOne({ email: normalizedEmail }).lean();
  if (existingUser) {
    throw new AppError('Cette adresse email est déjà utilisée.', 409);
  }

  const citoyenRole = await Role.findOne({ code: ROLES.CITOYEN });
  if (!citoyenRole) {
    throw new AppError('Rôle CITOYEN introuvable dans la base de données.', 500);
  }

  const user = await User.create({
    nom: String(nom).trim(),
    prenom: String(prenom).trim(),
    email: normalizedEmail,
    motDePasse: String(motDePasse),
    telephone: telephone ? String(telephone).trim() : '',
    adresse: adresse ? String(adresse).trim() : '',
    roleId: citoyenRole._id,
  });

  await user.populate('roleId', 'code nom');

  return {
    user: formatUserResponse(user),
  };
};

const loginUser = async ({ email, motDePasse }) => {
  if (!email || !motDePasse) {
    throw new AppError("L'email et le mot de passe sont obligatoires.", 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError("Le format de l'adresse email est invalide.", 400);
  }

  const user = await User.findOne({ email: normalizedEmail })
    .select('+motDePasse')
    .populate('roleId', 'code nom permissions');

  if (!user) {
    throw new AppError('Identifiants invalides.', 401);
  }

  const isPasswordValid = await user.comparePassword(String(motDePasse));
  if (!isPasswordValid) {
    throw new AppError('Identifiants invalides.', 401);
  }

  if (user.statut !== USER_STATUSES.ACTIF) {
    throw new AppError(
      "Votre compte est actuellement inactif ou suspendu. Contactez l'administrateur.",
      403
    );
  }

  const roleCode = user.roleId?.code;
  const token = signAccessToken({
    sub: user._id.toString(),
    role: roleCode,
  });

  return {
    token,
    user: formatUserResponse(user),
  };
};

module.exports = {
  registerCitizen,
  loginUser,
  formatUserResponse,
};
