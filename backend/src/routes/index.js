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

module.exports = router;
