const express = require('express');
const router = express.Router();

const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeaturedProducts,
  getNewArrivals,
  getSaleProducts,
  getProductsByCategory,
  addReview
} = require('../controllers/productController');

const { protect, adminOnly } = require('../middleware/auth');
const { productValidation } = require('../middleware/validator');

/**
 * @route   GET /api/products/featured
 * @desc    Get featured products
 * @access  Public
 */
router.get('/featured', getFeaturedProducts);

/**
 * @route   GET /api/products/new-arrivals
 * @desc    Get new arrivals
 * @access  Public
 */
router.get('/new-arrivals', getNewArrivals);

/**
 * @route   GET /api/products/sale
 * @desc    Get sale products
 * @access  Public
 */
router.get('/sale', getSaleProducts);

/**
 * @route   GET /api/products/category/:category
 * @desc    Get products by category
 * @access  Public
 */
router.get('/category/:category', getProductsByCategory);

/**
 * @route   GET /api/products
 * @desc    Get all products
 * @access  Public
 */
router.get('/', getProducts);

/**
 * @route   POST /api/products
 * @desc    Create product
 * @access  Private/Admin
 */
router.post('/', protect, adminOnly, productValidation, createProduct);

/**
 * @route   GET /api/products/:id
 * @desc    Get single product
 * @access  Public
 */
router.get('/:id', getProduct);

/**
 * @route   PUT /api/products/:id
 * @desc    Update product
 * @access  Private/Admin
 */
router.put('/:id', protect, adminOnly, updateProduct);

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete product
 * @access  Private/Admin
 */
router.delete('/:id', protect, adminOnly, deleteProduct);

/**
 * @route   POST /api/products/:id/reviews
 * @desc    Add product review
 * @access  Private
 */
router.post('/:id/reviews', protect, addReview);

module.exports = router;
