const express = require('express');

const router = express.Router();

const {
    getHostDashboard,
    getHostProperties,
    getHostBookings,
    updateBookingStatus
} = require('../controllers/hostController');

const {
    protect
} = require('../middleware/authMiddleware');

router.get('/dashboard', protect, getHostDashboard);

router.get('/properties', protect, getHostProperties);

router.get('/bookings', protect, getHostBookings);

router.put(
    '/bookings/:id/status',
    protect,
    updateBookingStatus
);

module.exports = router;