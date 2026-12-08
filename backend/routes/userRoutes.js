const express = require('express');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

const ALLOWED_ROLES = ['customer', 'agent', 'admin'];

/**
 * GET /api/v1/users
 * Admin-only endpoint listing all registered accounts (without password hashes).
 */
router.get('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const users = await Customer.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/users/:id/role
 * Admin-only endpoint to update a user's role between customer, agent, and admin.
 */
router.patch('/:id/role', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { role } = req.body || {};

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be 'customer', 'agent', or 'admin'",
      });
    }

    if (req.params.id === req.user.id && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot demote your own active admin account',
      });
    }

    const user = await Customer.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
