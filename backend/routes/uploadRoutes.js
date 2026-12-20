const express = require('express');

const router = express.Router();

const {
    protect
} = require('../middleware/authMiddleware');

const {
    uploadImages
} = require('../middleware/uploadMiddleware');

const {
    uploadPropertyImages
} = require('../controllers/uploadController');

const hostOnly = (req, res, next) => {
    if (req.user.role !== 'host') {
        return res.status(403).json({
            message: 'Only hosts can upload property images'
        });
    }

    next();
};

router.post(
    '/',
    protect,
    hostOnly,
    uploadImages,
    uploadPropertyImages
);

module.exports = router;