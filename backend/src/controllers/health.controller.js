const asyncHandler = require('../utils/asyncHandler');
const healthService = require('../services/health.service');

const getHealth = asyncHandler(async (req, res) => {
  const health = await healthService.getHealthStatus();
  const isHealthy = health.database.state === 'connected' && health.database.ping === 'ok';

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    message: isHealthy
      ? 'Serveur Express et connexion MongoDB opérationnels'
      : 'Serveur Express actif mais MongoDB indisponible',
    data: health,
  });
});

module.exports = {
  getHealth,
};
