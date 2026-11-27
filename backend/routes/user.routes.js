const router = require('express').Router();
const { body, param } = require('express-validator');
const ctrl = require('../controllers/user.controller');
const { authUser } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate');
const { authLimiter } = require('../middlewares/rateLimit');

const password = body('password')
  .isString()
  .isLength({ min: 8, max: 72 })
  .withMessage('Password must be 8-72 characters')
  .matches(/[A-Za-z]/)
  .withMessage('Password must contain a letter')
  .matches(/\d/)
  .withMessage('Password must contain a number');

router.post(
  '/signup',
  authLimiter,
  body('firstname').isString().trim().isLength({ min: 2, max: 40 }).withMessage('First name must be 2-40 characters'),
  body('lastname').optional({ values: 'falsy' }).isString().trim().isLength({ max: 40 }).withMessage('Last name is too long'),
  body('email').isEmail().withMessage('Please enter a valid email').bail().trim().toLowerCase(),
  body('phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }).withMessage('Phone number is too long'),
  password,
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

router.get('/profile', authUser, ctrl.profile);

router.patch(
  '/profile',
  authUser,
  body('firstname').optional().isString().trim().isLength({ min: 2, max: 40 }).withMessage('First name must be 2-40 characters'),
  body('lastname').optional().isString().trim().isLength({ max: 40 }),
  body('phone').optional().isString().trim().isLength({ max: 20 }),
  validate,
  ctrl.updateProfile,
);

router.post(
  '/places',
  authUser,
  body('label').isString().trim().isLength({ min: 1, max: 30 }).withMessage('Label must be 1-30 characters'),
  body('address').isString().trim().isLength({ min: 2, max: 300 }).withMessage('Address is required'),
  body('lat').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude').toFloat(),
  body('lng').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude').toFloat(),
  validate,
  ctrl.addPlace,
);

router.delete('/places/:placeId', authUser, param('placeId').isMongoId().withMessage('Invalid place id'), validate, ctrl.removePlace);

router.post('/logout', authUser, ctrl.logout);

module.exports = router;
