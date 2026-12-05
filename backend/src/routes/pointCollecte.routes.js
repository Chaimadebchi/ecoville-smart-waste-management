const express = require('express');
const pointCollecteController = require('../controllers/pointCollecte.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.use(authenticate);

router.get('/', pointCollecteController.listPointsCollecte);
router.get('/:id', pointCollecteController.getPointCollecteById);
router.post(
  '/',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  pointCollecteController.createPointCollecte
);
router.put(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  pointCollecteController.updatePointCollecte
);
router.patch(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  pointCollecteController.updatePointCollecte
);
router.delete(
  '/:id',
  authorizeRoles(ROLES.SUPERVISEUR, ROLES.ADMINISTRATEUR),
  pointCollecteController.deletePointCollecte
);

module.exports = router;
