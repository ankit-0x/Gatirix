const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/ride.controller');
const { authUser, authCaptain, authAny } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate');
const { VEHICLE_TYPES, PREFERENCES } = require('../config/constants');

const placeRules = (name) => [
  body(`${name}.address`).isString().trim().isLength({ min: 2, max: 300 }).withMessage(`A ${name} address is required`),
  body(`${name}.lat`).isFloat({ min: -90, max: 90 }).withMessage(`Invalid ${name} latitude`).toFloat(),
  body(`${name}.lng`).isFloat({ min: -180, max: 180 }).withMessage(`Invalid ${name} longitude`).toFloat(),
];
const rideId = param('id').isMongoId().withMessage('Invalid ride id');

// ---- rider ----
router.post('/quote', authUser, ...placeRules('pickup'), ...placeRules('destination'), body('promoCode').optional({ values: 'falsy' }).isString().isLength({ max: 20 }), validate, ctrl.quote);

router.post(
  '/',
  authUser,
  ...placeRules('pickup'),
  ...placeRules('destination'),
  body('vehicleType').isIn(VEHICLE_TYPES).withMessage('Choose a valid vehicle type'),
  body('paymentMethod').optional().isIn(['cash', 'wallet']).withMessage('Invalid payment method'),
  body('promoCode').optional({ values: 'falsy' }).isString().isLength({ max: 20 }),
  body('preferences').optional().isArray({ max: 4 }).withMessage('Invalid preferences'),
  body('preferences.*').optional().isIn(PREFERENCES).withMessage('Invalid preference'),
  validate,
  ctrl.create,
);

// ---- static paths must come before '/:id' ----
router.get('/active', authAny, ctrl.active);
router.get('/history', authAny, ctrl.history);
router.get('/offers', authCaptain, ctrl.offers);

router.get('/:id', authAny, rideId, validate, ctrl.get);
router.get('/:id/messages', authAny, rideId, validate, ctrl.messages);
router.post('/:id/cancel', authAny, rideId, body('reason').optional().isString().isLength({ max: 200 }), validate, ctrl.cancel);
router.post(
  '/:id/rate',
  authAny,
  rideId,
  body('stars').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt(),
  body('comment').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
  body('tip').optional({ values: 'falsy' }).isInt({ min: 0, max: 500 }).toInt(),
  validate,
  ctrl.rate,
);
router.post(
  '/:id/sos',
  authAny,
  rideId,
  body('lat').optional().isFloat({ min: -90, max: 90 }).toFloat(),
  body('lng').optional().isFloat({ min: -180, max: 180 }).toFloat(),
  validate,
  ctrl.sos,
);

// ---- captain ----
router.post('/:id/accept', authCaptain, rideId, validate, ctrl.accept);
router.post('/:id/skip', authCaptain, rideId, validate, ctrl.skip);
router.post('/:id/arrived', authCaptain, rideId, validate, ctrl.arrived);
router.post(
  '/:id/start',
  authCaptain,
  rideId,
  body('otp').isString().matches(/^\d{4}$/).withMessage('OTP must be 4 digits'),
  validate,
  ctrl.start,
);
router.post('/:id/complete', authCaptain, rideId, validate, ctrl.complete);

module.exports = router;
