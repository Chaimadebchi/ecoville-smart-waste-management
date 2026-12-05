const asyncHandler = require('../utils/asyncHandler');
const maintenanceService = require('../services/maintenance.service');

const listMaintenances = asyncHandler(async (req, res) => {
  const result = await maintenanceService.listMaintenances(req.query);
  res.status(200).json({
    success: true,
    count: result.maintenances.length,
    pagination: result.pagination,
    data: { maintenances: result.maintenances },
  });
});

const getMaintenanceById = asyncHandler(async (req, res) => {
  const maintenance = await maintenanceService.getMaintenanceById(req.params.id);
  res.status(200).json({
    success: true,
    data: { maintenance },
  });
});

const createMaintenance = asyncHandler(async (req, res) => {
  const maintenance = await maintenanceService.createMaintenance(req.body, req.user.id);
  res.status(201).json({
    success: true,
    message: 'Maintenance enregistrée avec succès.',
    data: { maintenance },
  });
});

const updateMaintenance = asyncHandler(async (req, res) => {
  const maintenance = await maintenanceService.updateMaintenance(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Maintenance mise à jour avec succès.',
    data: { maintenance },
  });
});

const deleteMaintenance = asyncHandler(async (req, res) => {
  await maintenanceService.deleteMaintenance(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Maintenance supprimée avec succès.',
  });
});

module.exports = {
  listMaintenances,
  getMaintenanceById,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
};
