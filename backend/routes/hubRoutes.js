const express = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache, HUBS_CACHE_KEY } = require('../utils/cache');

const router = express.Router();

/**
 * GET /api/v1/hubs
 * Public endpoint returning all hubs, cached in memory for 60 seconds.
 */
router.get('/', async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        hubs: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      hubs,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/v1/hubs
 * Admin-only endpoint to create a new hub and invalidate the hubs cache.
 */
router.post('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, city, pincode, isOperational } = req.body || {};

    const hub = await Hub.create({
      name,
      city,
      pincode,
      isOperational: isOperational !== undefined ? Boolean(isOperational) : true,
    });

    cache.del(HUBS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      hub,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/v1/hubs/:id
 * Agent/Admin endpoint toggling isOperational and invalidating the hubs cache.
 */
router.patch('/:id', authGuard, authorize('agent', 'admin'), async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      hub,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
