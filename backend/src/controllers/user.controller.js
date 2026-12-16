const asyncHandler = require('../utils/asyncHandler');
const userService = require('../services/user.service');

const createInternalUser = asyncHandler(async (req, res) => {
  const user = await userService.createInternalUser(req.body);

  res.status(201).json({
    success: true,
    message: 'Compte interne créé avec succès.',
    data: { user },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(req.query);

  res.status(200).json({
    success: true,
    count: result.users.length,
    pagination: result.pagination,
    data: { users: result.users },
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id, req.user);

  res.status(200).json({
    success: true,
    data: { user },
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: 'Utilisateur mis à jour avec succès.',
    data: { user },
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(req.params.id, req.body?.statut, req.user.id);

  res.status(200).json({
    success: true,
    message: 'Statut utilisateur mis à jour avec succès.',
    data: { user },
  });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const user = await userService.updateUserRole(req.params.id, req.body?.role, req.user.id);

  res.status(200).json({
    success: true,
    message: 'Rôle utilisateur mis à jour avec succès.',
    data: { user },
  });
});

const getMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.getMyProfile(req.user.id);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateMyProfile(req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Profil personnel mis à jour avec succès.',
    data: { user },
  });
});

const changeMyPassword = asyncHandler(async (req, res) => {
  const result = await userService.changeMyPassword(req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Mot de passe modifié avec succès.',
    data: result,
  });
});

const updateMyAvatar = asyncHandler(async (req, res) => {
  const user = await userService.updateMyAvatar(req.user.id, req.file);
  res.status(200).json({
    success: true,
    message: 'Photo de profil mise à jour avec succès.',
    data: { user },
  });
});

const getMyAvatar = asyncHandler(async (req, res) => {
  const file = await userService.getMyAvatarFile(req.user.id);
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Cache-Control', 'private, no-cache');
  res.sendFile(file.filePath);
});

const deleteMyAvatar = asyncHandler(async (req, res) => {
  const user = await userService.deleteMyAvatar(req.user.id);
  res.status(200).json({
    success: true,
    message: 'Photo de profil supprimée.',
    data: { user },
  });
});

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
  getMyAvatar,
  deleteMyAvatar,
};
