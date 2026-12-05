const express = require('express');
const tourneeController = require('../controllers/tournee.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.listTournees
);
router.get(
  '/:id',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.getTourneeById
);
router.post(
  '/',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.createTournee
);
router.patch(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.updateTournee
);
router.delete(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.deleteTournee
);

router.patch(
  '/:id/demarrer',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.startTournee
);
router.patch(
  '/:id/etapes/:etapeId',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.updateEtape
);
router.patch(
  '/:id/cloturer',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.closeTournee
);
router.post(
  '/:id/correction',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  tourneeController.addExceptionalCorrection
);

module.exports = router;
