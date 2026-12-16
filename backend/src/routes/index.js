const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const zoneRoutes = require('./zone.routes');
const pointCollecteRoutes = require('./pointCollecte.routes');
const bacRoutes = require('./bac.routes');
const camionRoutes = require('./camion.routes');
const maintenanceRoutes = require('./maintenance.routes');
const tourneeRoutes = require('./tournee.routes');
const releveRoutes = require('./releve.routes');
const alerteRoutes = require('./alerte.routes');
const reclamationRoutes = require('./reclamation.routes');
const notificationRoutes = require('./notification.routes');
const rapportRoutes = require('./rapport.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/zones', zoneRoutes);
router.use('/points-collecte', pointCollecteRoutes);
router.use('/bacs', bacRoutes);
router.use('/camions', camionRoutes);
router.use('/maintenances', maintenanceRoutes);
router.use('/tournees', tourneeRoutes);
router.use('/releves', releveRoutes);
router.use('/alertes', alerteRoutes);
router.use('/reclamations', reclamationRoutes);
router.use('/notifications', notificationRoutes);
router.use('/rapports', rapportRoutes);

module.exports = router;
