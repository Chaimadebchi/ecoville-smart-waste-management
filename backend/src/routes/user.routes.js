const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get('/', authorizeRoles(ROLES.ADMINISTRATEUR, ROLES.SUPERVISEUR), userController.listUsers);
router.post('/internal', authorizeRoles(ROLES.ADMINISTRATEUR), userController.createInternalUser);

router.get('/:id', userController.getUserById);
router.patch('/:id', authorizeRoles(ROLES.ADMINISTRATEUR), userController.updateUser);
router.patch('/:id/statut', authorizeRoles(ROLES.ADMINISTRATEUR), userController.updateUserStatus);
router.patch('/:id/role', authorizeRoles(ROLES.ADMINISTRATEUR), userController.updateUserRole);

module.exports = router;
