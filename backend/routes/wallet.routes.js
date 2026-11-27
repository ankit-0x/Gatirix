const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/wallet.controller');
const { authUser } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate');

const amount = body('amount').isInt({ min: 10, max: 5000 }).withMessage('Amount must be between ₹10 and ₹5000').toInt();

router.get('/', authUser, ctrl.get);
router.post('/razorpay/order', authUser, amount, validate, ctrl.createOrder);
router.post(
  '/razorpay/verify',
  authUser,
  body('razorpay_order_id').isString().notEmpty(),
  body('razorpay_payment_id').isString().notEmpty(),
  body('razorpay_signature').isString().notEmpty(),
  validate,
  ctrl.verifyPayment,
);

module.exports = router;