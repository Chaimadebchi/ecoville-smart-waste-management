const express = require('express');
const rapportController = require('../controllers/rapport.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get(
  '/operationnel',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  rapportController.getOperationalReport
);
router.get(
  '/tournees/export-csv',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  rapportController.exportToursCsv
);

module.exports = router;
