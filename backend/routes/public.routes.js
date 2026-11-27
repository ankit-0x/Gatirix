const router = require('express').Router();
const { param } = require('express-validator');
const ctrl = require('../controllers/ride.controller');
const configCtrl = require('../controllers/config.controller');
const validate = require('../middlewares/validate');

router.get('/config', configCtrl.get);
router.get(
  '/track/:token',
  param('token').isString().isLength({ min: 10, max: 64 }).isAlphanumeric().withMessage('Invalid trip link'),
  validate,
  ctrl.publicTrack,
);

module.exports = router;
