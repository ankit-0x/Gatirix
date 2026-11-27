const router = require('express').Router();
const { body, query } = require('express-validator');
const ctrl = require('../controllers/captain.controller');
const { authCaptain } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate');
const { authLimiter } = require('../middlewares/rateLimit');
const { VEHICLE_TYPES } = require('../config/constants');

router.post(
  '/signup',
  authLimiter,
  body('firstname').isString().trim().isLength({ min: 2, max: 40 }).withMessage('First name must be 2-40 characters'),
  body('lastname').optional({ values: 'falsy' }).isString().trim().isLength({ max: 40 }),
  body('email').isEmail().withMessage('Please enter a valid email').bail().trim().toLowerCase(),
  body('phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }),
  body('password')
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be 8-72 characters')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number'),
  body('vehicle.color').isString().trim().isLength({ min: 3, max: 30 }).withMessage('Vehicle color must be 3-30 characters'),
  body('vehicle.plate').isString().trim().isLength({ min: 3, max: 20 }).withMessage('Enter a valid number plate'),
  body('vehicle.model').optional({ values: 'falsy' }).isString().trim().isLength({ max: 40 }),
  body('vehicle.capacity').isInt({ min: 1, max: 10 }).withMessage('Capacity must be 1-10').toInt(),
  body('vehicle.vehicleType').isIn(VEHICLE_TYPES).withMessage('Choose a valid vehicle type'),
  validate,
  ctrl.register,
);

router.post(
  '/login',
  authLimiter,
  body('email').isEmail().withMessage('Please enter a valid email').bail().trim().toLowerCase(),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate,
  ctrl.login,
);

router.get('/profile', authCaptain, ctrl.profile);

router.patch(
  '/status',
  authCaptain,
  body('online').isBoolean().withMessage('online must be true or false').toBoolean(),
  body('lat').optional().isFloat({ min: -90, max: 90 }).toFloat(),
  body('lng').optional().isFloat({ min: -180, max: 180 }).toFloat(),
  validate,
  ctrl.setStatus,
);

router.get('/earnings', authCaptain, ctrl.earnings);
router.get('/demand', authCaptain, query('lat').optional().isFloat(), query('lng').optional().isFloat(), validate, ctrl.demand);
router.post('/logout', authCaptain, ctrl.logout);

module.exports = router;
