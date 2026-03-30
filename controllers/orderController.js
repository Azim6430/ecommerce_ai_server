const Order = require('../models/Order');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');

/**
 * @desc    Get all orders
 * @route   GET /api/orders
 * @access  Private/Admin
 */
const getOrders = asyncHandler(async (req, res, next) => {
  const orders = await Order.find()
    .populate('user', 'name email')
    .populate('orderItems.product', 'name images')
    .sort('-createdAt');

  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders
  });
});

/**
 * @desc    Get single order
 * @route   GET /api/orders/:id
 * @access  Private
 */
const getOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email')
    .populate('orderItems.product', 'name images');

  if (!order) {
    return next(new ErrorResponse(`Order not found with id of ${req.params.id}`, 404));
  }

  // Check if user owns the order or is admin
  if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this order', 403));
  }

  res.status(200).json({
    success: true,
    data: order
  });
});

/**
 * @desc    Get logged in user orders
 * @route   GET /api/orders/myorders
 * @access  Private
 */
const getMyOrders = asyncHandler(async (req, res, next) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;

  const orders = await Order.find({ user: req.user.id })
    .populate('orderItems.product', 'name images')
    .sort('-createdAt')
    .skip(startIndex)
    .limit(limit);

  const total = await Order.countDocuments({ user: req.user.id });

  res.status(200).json({
    success: true,
    count: orders.length,
    total,
    data: orders
  });
});

/**
 * @desc    Create new order
 * @route   POST /api/orders
 * @access  Private
 */
const createOrder = asyncHandler(async (req, res, next) => {
  const {
    orderItems,
    shippingAddress,
    billingAddress,
    paymentInfo,
    prices,
    notes
  } = req.body;

  if (!orderItems || orderItems.length === 0) {
    return next(new ErrorResponse('No order items', 400));
  }

  // Verify products exist and have sufficient inventory
  for (const item of orderItems) {
    const product = await Product.findById(item.product);
    if (!product) {
      return next(new ErrorResponse(`Product not found: ${item.product}`, 404));
    }

    // Check inventory if size/color specified
    if (item.size || item.color) {
      const inventoryItem = product.inventory.find(
        inv => inv.size === item.size && inv.color === item.color
      );
      if (!inventoryItem || inventoryItem.quantity < item.quantity) {
        return next(
          new ErrorResponse(
            `Insufficient inventory for ${product.name} (${item.size || 'N/A'}, ${item.color || 'N/A'})`,
            400
          )
        );
      }
    }
  }

  // Create order
  const order = await Order.create({
    user: req.user.id,
    orderItems,
    shippingAddress,
    billingAddress: billingAddress || shippingAddress,
    paymentInfo,
    prices,
    notes
  });

  // Update inventory
  for (const item of orderItems) {
    const product = await Product.findById(item.product);
    if (item.size || item.color) {
      const inventoryIndex = product.inventory.findIndex(
        inv => inv.size === item.size && inv.color === item.color
      );
      if (inventoryIndex >= 0) {
        product.inventory[inventoryIndex].quantity -= item.quantity;
        await product.save();
      }
    }
  }

  res.status(201).json({
    success: true,
    data: order
  });
});

/**
 * @desc    Update order status
 * @route   PUT /api/orders/:id/status
 * @access  Private/Admin
 */
const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { status } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse(`Order not found with id of ${req.params.id}`, 404));
  }

  order.status = status;

  if (status === 'delivered') {
    order.isDelivered = true;
    order.deliveredAt = new Date();
    order.shippingInfo.deliveredAt = new Date();
  }

  await order.save();

  res.status(200).json({
    success: true,
    data: order
  });
});

/**
 * @desc    Update payment status
 * @route   PUT /api/orders/:id/pay
 * @access  Private/Admin
 */
const updatePaymentStatus = asyncHandler(async (req, res, next) => {
  const { status, transactionId } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse(`Order not found with id of ${req.params.id}`, 404));
  }

  order.paymentInfo.status = status;
  if (transactionId) {
    order.paymentInfo.transactionId = transactionId;
  }
  if (status === 'completed') {
    order.paymentInfo.paidAt = new Date();
  }

  await order.save();

  res.status(200).json({
    success: true,
    data: order
  });
});

/**
 * @desc    Add shipping info
 * @route   PUT /api/orders/:id/shipping
 * @access  Private/Admin
 */
const addShippingInfo = asyncHandler(async (req, res, next) => {
  const { carrier, trackingNumber } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse(`Order not found with id of ${req.params.id}`, 404));
  }

  order.shippingInfo.carrier = carrier;
  order.shippingInfo.trackingNumber = trackingNumber;
  order.shippingInfo.shippedAt = new Date();
  order.status = 'shipped';

  await order.save();

  res.status(200).json({
    success: true,
    data: order
  });
});

/**
 * @desc    Cancel order
 * @route   PUT /api/orders/:id/cancel
 * @access  Private
 */
const cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorResponse(`Order not found with id of ${req.params.id}`, 404));
  }

  // Check if user owns the order or is admin
  if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to cancel this order', 403));
  }

  // Can only cancel pending or processing orders
  if (!['pending', 'processing'].includes(order.status)) {
    return next(new ErrorResponse('Cannot cancel order at this stage', 400));
  }

  // Restore inventory
  for (const item of order.orderItems) {
    const product = await Product.findById(item.product);
    if (item.size || item.color) {
      const inventoryIndex = product.inventory.findIndex(
        inv => inv.size === item.size && inv.color === item.color
      );
      if (inventoryIndex >= 0) {
        product.inventory[inventoryIndex].quantity += item.quantity;
        await product.save();
      }
    }
  }

  order.status = 'cancelled';
  await order.save();

  res.status(200).json({
    success: true,
    message: 'Order cancelled successfully',
    data: order
  });
});

/**
 * @desc    Get order stats
 * @route   GET /api/orders/stats/overview
 * @access  Private/Admin
 */
const getOrderStats = asyncHandler(async (req, res, next) => {
  const stats = await Order.aggregate([
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$prices.totalPrice' },
        avgOrderValue: { $avg: '$prices.totalPrice' }
      }
    }
  ]);

  const statusCounts = await Order.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      overview: stats[0] || { totalOrders: 0, totalRevenue: 0, avgOrderValue: 0 },
      statusCounts
    }
  });
});

module.exports = {
  getOrders,
  getOrder,
  getMyOrders,
  createOrder,
  updateOrderStatus,
  updatePaymentStatus,
  addShippingInfo,
  cancelOrder,
  getOrderStats
};
