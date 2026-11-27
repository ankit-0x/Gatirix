const router = require('express').Router();
const { body, query } = require('express-validator');
const ctrl = require('../controllers/maps.controller');
const { authAny } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate');
const { searchLimiter } = require('../middlewares/rateLimit');

const point = (name) => [
  body(`${name}.lat`).isFloat({ min: -90, max: 90 }).withMessage(`Invalid ${name} latitude`).toFloat(),
  body(`${name}.lng`).isFloat({ min: -180, max: 180 }).withMessage(`Invalid ${name} longitude`).toFloat(),
];

router.get(
  '/suggest',
  authAny,
  searchLimiter,
  query('q').isString().trim().isLength({ min: 2, max: 120 }).withMessage('Type at least 2 characters'),
  validate,
  ctrl.suggest,
);

router.get(
  '/reverse',
  authAny,
  searchLimiter,
  query('lat').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  query('lng').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
  validate,
  ctrl.reverse,
);

router.post('/route', authAny, searchLimiter, point('origin'), point('destination'), validate, ctrl.route);

module.exports = router;
