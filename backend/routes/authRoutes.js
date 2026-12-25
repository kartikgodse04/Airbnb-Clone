const express = require('express');
const { rateLimit } = require('express-rate-limit');

const router = express.Router();

const {
    registerUser,
    loginUser,
    getProfile,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword
} = require('../controllers/authController');

const {
    protect
} = require('../middleware/authMiddleware');

// Forgot password rate limiter

const forgotPasswordLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 5,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        message: 'Too many password reset requests. Please try again after 15 minutes.'
    }

});

// Reset password rate limiter

const resetPasswordLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 10,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        message: 'Too many attempts. Please try again after 15 minutes.'
    }

});

// Register user

router.post('/register', registerUser);

// Login user

router.post('/login', loginUser);

// Get user profile

router.get('/profile', protect, getProfile);

// Update user profile

router.put('/profile', protect, updateProfile);

// Change user password

router.put('/change-password', protect, changePassword);

// Forgot password

router.post(
    '/forgot-password',
    forgotPasswordLimiter,
    forgotPassword
);

// Reset password

router.post(
    '/reset-password',
    resetPasswordLimiter,
    resetPassword
);

module.exports = router;