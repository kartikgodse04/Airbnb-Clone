const express = require('express');
const router = express.Router();

const {
    createBooking,
    getMyBookings,
    cancelBooking
} = require('../controllers/bookingController');

const { protect } = require('../middleware/authMiddleware');

// Create booking
router.post('/', protect, createBooking);

// Get my bookings
router.get('/my-bookings', protect, getMyBookings);

// Cancel booking
router.put('/:id/cancel', protect, cancelBooking);

module.exports = router;