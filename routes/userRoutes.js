const express = require('express');
const router = express.Router();

const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  activateUser,
  updateStats
} = require('../controllers/userController');

const { protect, adminOnly } = require('../middleware/auth');

/**
 * @route   GET /api/users
 * @desc    Get all users
 * @access  Private/Admin
 */
router.get('/', protect, adminOnly, getUsers);

/**
 * @route   POST /api/users
 * @desc    Create user
 * @access  Private/Admin
 */
router.post('/', protect, adminOnly, createUser);

/**
 * @route   GET /api/users/stats
 * @desc    Update user stats
 * @access  Private
 */
router.put('/stats', protect, updateStats);

/**
 * @route   GET /api/users/:id
 * @desc    Get single user
 * @access  Private/Admin
 */
router.get('/:id', protect, adminOnly, getUser);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Private/Admin
 */
router.put('/:id', protect, adminOnly, updateUser);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user (soft delete)
 * @access  Private/Admin
 */
router.delete('/:id', protect, adminOnly, deleteUser);

/**
 * @route   PUT /api/users/:id/activate
 * @desc    Activate user
 * @access  Private/Admin
 */
router.put('/:id/activate', protect, adminOnly, activateUser);

module.exports = router;
