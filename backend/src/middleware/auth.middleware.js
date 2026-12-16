const User = require('../models/User');
const AppError = require('../utils/AppError');
const { USER_STATUSES } = require('../constants/roles');
const { verifyAccessToken } = require('../utils/token');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentification requise (jeton Bearer manquant).', 401));
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(new AppError("Jeton d'authentification invalide.", 401));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      return next(new AppError('Jeton invalide ou expiré.', 401));
    }

    const user = await User.findById(decoded.sub).populate('roleId', 'code nom permissions');
    if (!user) {
      return next(new AppError('Utilisateur associé au jeton introuvable.', 401));
    }

    if (user.statut !== USER_STATUSES.ACTIF) {
      return next(new AppError('Compte inactif ou suspendu.', 403));
    }

    const hasAvatar = Boolean(user.avatar?.filename);
    req.user = {
      id: user._id.toString(),
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      telephone: user.telephone || '',
      adresse: user.adresse || '',
      statut: user.statut,
      role: user.roleId?.code,
      roleNom: user.roleId?.nom,
      permissions: user.roleId?.permissions || [],
      hasAvatar,
      avatarUpdatedAt: hasAvatar ? user.avatar.updatedAt || user.updatedAt : null,
    };

    return next();
  } catch (error) {
    return next(error);
  }
};

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentification requise.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError("Accès refusé : vous n'avez pas les autorisations nécessaires.", 403)
      );
    }

    return next();
  };
};

module.exports = {
  authenticate,
  authorizeRoles,
};
