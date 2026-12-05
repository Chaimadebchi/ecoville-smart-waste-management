const express = require('express');
const camionController = require('../controllers/camion.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  camionController.listCamions
);
router.get(
  '/:id',
  authorizeRoles(ROLES.AGENT_COLLECTE, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  camionController.getCamionById
);
router.post(
  '/',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  camionController.createCamion
);
router.put(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  camionController.updateCamion
);
router.patch(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  camionController.updateCamion
);
router.delete(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  camionController.deleteCamion
);

module.exports = router;
