const express = require('express');
const alerteController = require('../controllers/alerte.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get(
  '/parametres',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  alerteController.listAlertParams
);
router.put(
  '/parametres/:typeBac',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  alerteController.upsertAlertParam
);

router.get(
  '/',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  alerteController.listAlertes
);
router.patch(
  '/:id/statut',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  alerteController.updateAlerteStatut
);

module.exports = router;
