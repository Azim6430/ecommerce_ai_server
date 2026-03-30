const express = require('express');
const router = express.Router();

const {
  getOrders,
  getOrder,
  getMyOrders,
  createOrder,
  updateOrderStatus,
  updatePaymentStatus,
  addShippingInfo,
  cancelOrder,
  getOrderStats
} = require('../controllers/orderController');

const { protect, adminOnly } = require('../middleware/auth');
const { orderValidation } = require('../middleware/validator');

/**
 * @route   GET /api/orders/stats/overview
 * @desc    Get order statistics
 * @access  Private/Admin
 */
router.get('/stats/overview', protect, adminOnly, getOrderStats);

/**
 * @route   GET /api/orders/myorders
 * @desc    Get logged in user orders
 * @access  Private
 */
router.get('/myorders', protect, getMyOrders);

/**
 * @route   GET /api/orders
 * @desc    Get all orders
 * @access  Private/Admin
 */
router.get('/', protect, adminOnly, getOrders);

/**
 * @route   POST /api/orders
 * @desc    Create order
 * @access  Private
 */
router.post('/', protect, orderValidation, createOrder);

/**
 * @route   GET /api/orders/:id
 * @desc    Get single order
 * @access  Private
 */
router.get('/:id', protect, getOrder);

/**
 * @route   PUT /api/orders/:id/status
 * @desc    Update order status
 * @access  Private/Admin
 */
router.put('/:id/status', protect, adminOnly, updateOrderStatus);

/**
 * @route   PUT /api/orders/:id/pay
 * @desc    Update payment status
 * @access  Private/Admin
 */
router.put('/:id/pay', protect, adminOnly, updatePaymentStatus);

/**
 * @route   PUT /api/orders/:id/shipping
 * @desc    Add shipping info
 * @access  Private/Admin
 */
router.put('/:id/shipping', protect, adminOnly, addShippingInfo);

/**
 * @route   PUT /api/orders/:id/cancel
 * @desc    Cancel order
 * @access  Private
 */
router.put('/:id/cancel', protect, cancelOrder);

module.exports = router;
