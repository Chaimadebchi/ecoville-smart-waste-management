const asyncHandler = require('../utils/asyncHandler');
const tourneeService = require('../services/tournee.service');

const listTournees = asyncHandler(async (req, res) => {
  const result = await tourneeService.listTournees(req.query, req.user);
  res.status(200).json({
    success: true,
    count: result.tournees.length,
    pagination: result.pagination,
    data: { tournees: result.tournees },
  });
});

const getTourneeById = asyncHandler(async (req, res) => {
  const tournee = await tourneeService.getTourneeById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    data: { tournee },
  });
});

const createTournee = asyncHandler(async (req, res) => {
  const tournee = await tourneeService.createTournee(req.body, req.user.id);
  res.status(201).json({
    success: true,
    message: tournee.alerteDepassementCapacite
      ? 'Tournée créée avec alerte de dépassement de capacité (RG03).'
      : 'Tournée créée avec succès.',
    data: { tournee },
  });
});

const updateTournee = asyncHandler(async (req, res) => {
  const tournee = await tourneeService.updateTournee(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Tournée mise à jour avec succès.',
    data: { tournee },
  });
});

const startTournee = asyncHandler(async (req, res) => {
  const tournee = await tourneeService.startTournee(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: 'Tournée démarrée.',
    data: { tournee },
  });
});

const updateEtape = asyncHandler(async (req, res) => {
  const result = await tourneeService.updateEtape(
    req.params.id,
    req.params.etapeId,
    req.body,
    req.user
  );
  res.status(200).json({
    success: true,
    message: 'Étape de tournée mise à jour.',
    data: result,
  });
});

const closeTournee = asyncHandler(async (req, res) => {
  const tournee = await tourneeService.closeTournee(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: 'Tournée clôturée avec succès.',
    data: { tournee },
  });
});

const addExceptionalCorrection = asyncHandler(async (req, res) => {
  const tournee = await tourneeService.addExceptionalCorrection(
    req.params.id,
    req.body,
    req.user
  );
  res.status(200).json({
    success: true,
    message: 'Correction exceptionnelle enregistrée (RG04/RG09).',
    data: { tournee },
  });
});

const deleteTournee = asyncHandler(async (req, res) => {
  await tourneeService.deleteTournee(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Tournée supprimée avec succès.',
  });
});

module.exports = {
  listTournees,
  getTourneeById,
  createTournee,
  updateTournee,
  startTournee,
  updateEtape,
  closeTournee,
  addExceptionalCorrection,
  deleteTournee,
};
