const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCitizen(req.body);

  res.status(201).json({
    success: true,
    message: 'Inscription réussie. Vous pouvez maintenant vous connecter.',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body || {});

  res.status(200).json({
    success: true,
    message: 'Connexion réussie.',
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Profil utilisateur authentifié.',
    data: {
      user: req.user,
    },
  });
});

module.exports = {
  register,
  login,
  getMe,
};
