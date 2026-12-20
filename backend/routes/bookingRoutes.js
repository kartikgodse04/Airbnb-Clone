const express = require('express');
const router = express.Router();

const {
    createBooking,
    getMyBookings,
    cancelBooking,
    getPropertyAvailability
} = require('../controllers/bookingController');

const {
    protect
} = require('../middleware/authMiddleware');

// Create booking
router.post(
    '/',
    protect,
    createBooking
);

// Get guest bookings
router.get(
    '/my-bookings',
    protect,
    getMyBookings
);

// Get property availability
router.get(
    '/availability/:propertyId',
    getPropertyAvailability
);

// Cancel booking
router.put(
    '/:id/cancel',
    protect,
    cancelBooking
);

module.exports = router;