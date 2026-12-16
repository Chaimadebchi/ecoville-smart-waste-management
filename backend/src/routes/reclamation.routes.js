const express = require('express');
const reclamationController = require('../controllers/reclamation.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { uploadReclamationPhotos } = require('../middleware/upload.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get('/', reclamationController.listReclamations);
router.get('/:id/photos/:filename', reclamationController.getReclamationPhoto);
router.get('/:id', reclamationController.getReclamationById);
router.post(
  '/',
  authorizeRoles(ROLES.CITOYEN, ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  uploadReclamationPhotos,
  reclamationController.createReclamation
);
router.patch(
  '/:id/workflow',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  reclamationController.updateReclamationWorkflow
);

module.exports = router;
