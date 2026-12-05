const asyncHandler = require('../utils/asyncHandler');
const bacService = require('../services/bac.service');

const listBacs = asyncHandler(async (req, res) => {
  const result = await bacService.listBacs(req.query);
  res.status(200).json({
    success: true,
    count: result.bacs.length,
    pagination: result.pagination,
    data: { bacs: result.bacs },
  });
});

const getBacById = asyncHandler(async (req, res) => {
  const bac = await bacService.getBacById(req.params.id);
  res.status(200).json({
    success: true,
    data: { bac },
  });
});

const createBac = asyncHandler(async (req, res) => {
  const bac = await bacService.createBac(req.body);
  res.status(201).json({
    success: true,
    message: 'Bac créé avec succès.',
    data: { bac },
  });
});

const updateBac = asyncHandler(async (req, res) => {
  const bac = await bacService.updateBac(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Bac mis à jour avec succès.',
    data: { bac },
  });
});

const deleteBac = asyncHandler(async (req, res) => {
  await bacService.deleteBac(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Bac supprimé avec succès.',
  });
});

module.exports = {
  listBacs,
  getBacById,
  createBac,
  updateBac,
  deleteBac,
};
