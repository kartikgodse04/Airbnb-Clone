const express = require('express');
const router = express.Router();

const {
    getHostDashboard
} = require('../controllers/hostController');

const {
    protect
} = require('../middleware/authMiddleware');

router.get('/dashboard', protect, getHostDashboard);

module.exports = router;