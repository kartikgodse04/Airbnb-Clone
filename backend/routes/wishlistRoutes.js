
const express = require('express');

const router = express.Router();

const {
    addToWishlist,
    getMyWishlist,
    removeFromWishlist,
    checkWishlist
} = require('../controllers/wishlistController');

const {
    protect
} = require('../middleware/authMiddleware');


// Add property
router.post('/', protect, addToWishlist);


// Get my wishlist
router.get('/', protect, getMyWishlist);


// Check saved property
router.get(
    '/check/:propertyId',
    protect,
    checkWishlist
);


// Remove property
router.delete(
    '/:propertyId',
    protect,
    removeFromWishlist
);


module.exports = router;
