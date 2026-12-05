const express = require('express');
const bacController = require('../controllers/bac.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get('/', bacController.listBacs);
router.get('/:id', bacController.getBacById);
router.post('/', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), bacController.createBac);
router.put('/:id', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), bacController.updateBac);
router.patch('/:id', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), bacController.updateBac);
router.delete('/:id', authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR), bacController.deleteBac);

module.exports = router;
