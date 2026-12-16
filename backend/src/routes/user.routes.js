const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { uploadUserAvatar } = require('../middleware/upload.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

// Profil personnel (tous les rôles authentifiés, ID strictement issu du JWT)
router.get('/me', userController.getMyProfile);
router.put('/me', userController.updateMyProfile);
router.patch('/me/password', userController.changeMyPassword);
router.get('/me/avatar', userController.getMyAvatar);
router.post('/me/avatar', uploadUserAvatar, userController.updateMyAvatar);
router.delete('/me/avatar', userController.deleteMyAvatar);

router.get('/', authorizeRoles(ROLES.ADMINISTRATEUR, ROLES.SUPERVISEUR), userController.listUsers);
router.post('/internal', authorizeRoles(ROLES.ADMINISTRATEUR), userController.createInternalUser);

router.get('/:id', userController.getUserById);
router.patch('/:id', authorizeRoles(ROLES.ADMINISTRATEUR), userController.updateUser);
router.patch('/:id/statut', authorizeRoles(ROLES.ADMINISTRATEUR), userController.updateUserStatus);
router.patch('/:id/role', authorizeRoles(ROLES.ADMINISTRATEUR), userController.updateUserRole);

module.exports = router;
