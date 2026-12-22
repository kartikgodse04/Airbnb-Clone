const express = require('express');

const router = express.Router();

const {
    protect
} = require('../middleware/authMiddleware');

const {
    uploadImages,
    uploadProfileImage
} = require('../middleware/uploadMiddleware');

const {
    uploadPropertyImages,
    uploadUserProfileImage,
    removeUserProfileImage
} = require('../controllers/uploadController');

// Host-only middleware

const hostOnly = (req, res, next) => {

    if (req.user.role !== 'host') {
        return res.status(403).json({
            message: 'Only hosts can upload property images'
        });
    }

    next();
};

// Upload property images

router.post(
    '/',
    protect,
    hostOnly,
    uploadImages,
    uploadPropertyImages
);

// Upload or replace profile photo

router.post(
    '/profile',
    protect,
    uploadProfileImage,
    uploadUserProfileImage
);

// Remove profile photo

router.delete(
    '/profile',
    protect,
    removeUserProfileImage
);

module.exports = router;