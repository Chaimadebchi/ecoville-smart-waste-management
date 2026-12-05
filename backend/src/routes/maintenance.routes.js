const express = require('express');
const maintenanceController = require('../controllers/maintenance.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  maintenanceController.listMaintenances
);
router.get(
  '/:id',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  maintenanceController.getMaintenanceById
);
router.post(
  '/',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  maintenanceController.createMaintenance
);
router.patch(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  maintenanceController.updateMaintenance
);
router.delete(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  maintenanceController.deleteMaintenance
);

module.exports = router;
