const express = require('express');

const router = express.Router();

const {
    createMockPayment
} = require('../controllers/paymentController');

const {
    protect
} = require('../middleware/authMiddleware');

router.post('/mock', protect, createMockPayment);

module.exports = router;