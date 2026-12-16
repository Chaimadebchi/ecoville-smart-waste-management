const asyncHandler = require('../utils/asyncHandler');
const releveService = require('../services/releve.service');

const listReleves = asyncHandler(async (req, res) => {
  const result = await releveService.listReleves(req.query);
  res.status(200).json({
    success: true,
    count: result.releves.length,
    pagination: result.pagination,
    data: { releves: result.releves },
  });
});

const createManualReleve = asyncHandler(async (req, res) => {
  const result = await releveService.createManualReleve(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'Relevé enregistré avec succès.',
    data: result,
  });
});

const simulateReleves = asyncHandler(async (req, res) => {
  const result = await releveService.simulateReleves(req.body, req.user);
  res.status(201).json({
    success: true,
    message: `Simulation exécutée sur ${result.simulatedCount} bac(s).`,
    data: result,
  });
});

module.exports = {
  listReleves,
  createManualReleve,
  simulateReleves,
};
