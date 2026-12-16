const asyncHandler = require('../utils/asyncHandler');
const reclamationService = require('../services/reclamation.service');

const listReclamations = asyncHandler(async (req, res) => {
  const result = await reclamationService.listReclamations(req.query, req.user);
  res.status(200).json({
    success: true,
    count: result.reclamations.length,
    pagination: result.pagination,
    data: { reclamations: result.reclamations },
  });
});

const getReclamationById = asyncHandler(async (req, res) => {
  const reclamation = await reclamationService.getReclamationById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    data: { reclamation },
  });
});

const createReclamation = asyncHandler(async (req, res) => {
  const reclamation = await reclamationService.createReclamation(
    req.body,
    req.user,
    req.files || []
  );
  res.status(201).json({
    success: true,
    message: 'Réclamation déposée avec succès.',
    data: { reclamation },
  });
});

const getReclamationPhoto = asyncHandler(async (req, res) => {
  const photo = await reclamationService.getReclamationPhotoFile(
    req.params.id,
    req.params.filename,
    req.user
  );
  res.setHeader('Content-Type', photo.mimeType);
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.sendFile(photo.filePath);
});

const updateReclamationWorkflow = asyncHandler(async (req, res) => {
  const reclamation = await reclamationService.updateReclamationWorkflow(
    req.params.id,
    req.body,
    req.user
  );
  res.status(200).json({
    success: true,
    message: 'Réclamation mise à jour avec succès.',
    data: { reclamation },
  });
});

module.exports = {
  listReclamations,
  getReclamationById,
  createReclamation,
  getReclamationPhoto,
  updateReclamationWorkflow,
};
