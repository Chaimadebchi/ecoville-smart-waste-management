const express = require('express');
const releveController = require('../controllers/releve.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  releveController.listReleves
);
router.post(
  '/',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  releveController.createManualReleve
);
router.post(
  '/simuler',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  releveController.simulateReleves
);

module.exports = router;
