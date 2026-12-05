const express = require('express');
const zoneController = require('../controllers/zone.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get('/', zoneController.listZones);
router.get('/:id', zoneController.getZoneById);
router.post('/', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), zoneController.createZone);
router.put('/:id', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), zoneController.updateZone);
router.patch('/:id', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), zoneController.updateZone);
router.delete('/:id', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), zoneController.deleteZone);

module.exports = router;
