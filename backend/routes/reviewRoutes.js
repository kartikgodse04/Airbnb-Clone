
const express = require('express');
const router = express.Router();

const {
    createReview,
    getPropertyReviews,
    updateReview,
    deleteReview
} = require('../controllers/reviewController');

const { protect } = require('../middleware/authMiddleware');

// Add review
router.post('/', protect, createReview);

// Get property reviews
router.get('/property/:id', getPropertyReviews);

// Update review
router.put('/:id', protect, updateReview);

// Delete review
router.delete('/:id', protect, deleteReview);

module.exports = router;

