const asyncHandler = require('../utils/asyncHandler');
const zoneService = require('../services/zone.service');

const listZones = asyncHandler(async (req, res) => {
  const result = await zoneService.listZones(req.query);
  res.status(200).json({
    success: true,
    count: result.zones.length,
    pagination: result.pagination,
    data: { zones: result.zones },
  });
});

const getZoneById = asyncHandler(async (req, res) => {
  const zone = await zoneService.getZoneById(req.params.id);
  res.status(200).json({
    success: true,
    data: { zone },
  });
});

const createZone = asyncHandler(async (req, res) => {
  const zone = await zoneService.createZone(req.body);
  res.status(201).json({
    success: true,
    message: 'Zone créée avec succès.',
    data: { zone },
  });
});

const updateZone = asyncHandler(async (req, res) => {
  const zone = await zoneService.updateZone(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Zone mise à jour avec succès.',
    data: { zone },
  });
});

const deleteZone = asyncHandler(async (req, res) => {
  await zoneService.deleteZone(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Zone supprimée avec succès.',
  });
});

module.exports = {
  listZones,
  getZoneById,
  createZone,
  updateZone,
  deleteZone,
};
