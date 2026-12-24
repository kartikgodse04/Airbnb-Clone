const express = require('express');

const router = express.Router();

const {
    protect,
    adminOnly
} = require('../middleware/authMiddleware');

const {
    getDashboardStats,
    getAllUsers,
    getAllProperties,
    getAllBookings
} = require('../controllers/adminController');

// ==========================================
// ADMIN DASHBOARD
// ==========================================

router.get(
    '/dashboard',
    protect,
    adminOnly,
    getDashboardStats
);

// ==========================================
// ADMIN USER MANAGEMENT
// ==========================================

router.get(
    '/users',
    protect,
    adminOnly,
    getAllUsers
);

// ==========================================
// ADMIN PROPERTY MANAGEMENT
// ==========================================

router.get(
    '/properties',
    protect,
    adminOnly,
    getAllProperties
);

// ==========================================
// ADMIN BOOKING MANAGEMENT
// ==========================================

router.get(
    '/bookings',
    protect,
    adminOnly,
    getAllBookings
);

module.exports = router;