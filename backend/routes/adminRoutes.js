
const express = require('express');

const router = express.Router();

const {
    protect,
    adminOnly
} = require('../middleware/authMiddleware');

const {
    getDashboardStats,
    getAllUsers
} = require('../controllers/adminController');

// ==========================================
// ADMIN DASHBOARD STATISTICS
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

module.exports = router;
