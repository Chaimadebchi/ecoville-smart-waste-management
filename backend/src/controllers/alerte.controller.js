const asyncHandler = require('../utils/asyncHandler');
const alerteService = require('../services/alerte.service');

const listAlertParams = asyncHandler(async (req, res) => {
  const parametres = await alerteService.listAlertParams();
  res.status(200).json({
    success: true,
    count: parametres.length,
    data: { parametres },
  });
});

const upsertAlertParam = asyncHandler(async (req, res) => {
  const parametre = await alerteService.upsertAlertParam(
    req.params.typeBac,
    req.body,
    req.user.id
  );
  res.status(200).json({
    success: true,
    message: 'Paramètres de seuil mis à jour avec succès.',
    data: { parametre },
  });
});

const listAlertes = asyncHandler(async (req, res) => {
  const result = await alerteService.listAlertes(req.query);
  res.status(200).json({
    success: true,
    count: result.alertes.length,
    pagination: result.pagination,
    data: { alertes: result.alertes },
  });
});

const updateAlerteStatut = asyncHandler(async (req, res) => {
  const alerte = await alerteService.updateAlerteStatut(req.params.id, req.body, req.user);
  res.status(200).json({
    success: true,
    message: 'Statut de l’alerte mis à jour avec succès.',
    data: { alerte },
  });
});

module.exports = {
  listAlertParams,
  upsertAlertParam,
  listAlertes,
  updateAlerteStatut,
};
