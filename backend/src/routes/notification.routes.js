const express = require('express');
const notificationController = require('../controllers/notification.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', notificationController.listMyNotifications);
router.patch('/lire-tout', notificationController.markAllAsRead);
router.patch('/:id/lire', notificationController.markAsRead);

module.exports = router;
