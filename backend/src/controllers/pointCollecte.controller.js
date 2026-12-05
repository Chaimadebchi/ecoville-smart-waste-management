const asyncHandler = require('../utils/asyncHandler');
const pointCollecteService = require('../services/pointCollecte.service');

const listPointsCollecte = asyncHandler(async (req, res) => {
  const result = await pointCollecteService.listPointsCollecte(req.query);
  res.status(200).json({
    success: true,
    count: result.points.length,
    pagination: result.pagination,
    data: { points: result.points },
  });
});

const getPointCollecteById = asyncHandler(async (req, res) => {
  const point = await pointCollecteService.getPointCollecteById(req.params.id);
  res.status(200).json({
    success: true,
    data: { point },
  });
});

const createPointCollecte = asyncHandler(async (req, res) => {
  const point = await pointCollecteService.createPointCollecte(req.body);
  res.status(201).json({
    success: true,
    message: 'Point de collecte créé avec succès.',
    data: { point },
  });
});

const updatePointCollecte = asyncHandler(async (req, res) => {
  const point = await pointCollecteService.updatePointCollecte(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Point de collecte mis à jour avec succès.',
    data: { point },
  });
});

const deletePointCollecte = asyncHandler(async (req, res) => {
  await pointCollecteService.deletePointCollecte(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Point de collecte supprimé avec succès.',
  });
});

module.exports = {
  listPointsCollecte,
  getPointCollecteById,
  createPointCollecte,
  updatePointCollecte,
  deletePointCollecte,
};
