const asyncHandler = require('../utils/asyncHandler');
const camionService = require('../services/camion.service');

const listCamions = asyncHandler(async (req, res) => {
  const result = await camionService.listCamions(req.query);
  res.status(200).json({
    success: true,
    count: result.camions.length,
    pagination: result.pagination,
    data: { camions: result.camions },
  });
});

const getCamionById = asyncHandler(async (req, res) => {
  const camion = await camionService.getCamionById(req.params.id);
  res.status(200).json({
    success: true,
    data: { camion },
  });
});

const createCamion = asyncHandler(async (req, res) => {
  const camion = await camionService.createCamion(req.body);
  res.status(201).json({
    success: true,
    message: 'Camion créé avec succès.',
    data: { camion },
  });
});

const updateCamion = asyncHandler(async (req, res) => {
  const camion = await camionService.updateCamion(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Camion mis à jour avec succès.',
    data: { camion },
  });
});

const deleteCamion = asyncHandler(async (req, res) => {
  await camionService.deleteCamion(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Camion supprimé avec succès.',
  });
});

module.exports = {
  listCamions,
  getCamionById,
  createCamion,
  updateCamion,
  deleteCamion,
};
