
const Review = require('../models/Review');
const Property = require('../models/Property');
const Booking = require('../models/Booking');

// Add review
const createReview = async (req, res) => {
    try {
        const { property, rating, comment } = req.body;

        if (req.user.role !== 'guest') {
            return res.status(403).json({
                message: 'Only guests can add reviews'
            });
        }

        if (!property || !Number.isInteger(rating) ||
            rating < 1 || rating > 5 ||
            typeof comment !== 'string' ||
            !comment.trim()) {
            return res.status(400).json({
                message: 'Enter property, valid rating and comment'
            });
        }

        const existingProperty = await Property.findById(property);

        if (!existingProperty) {
            return res.status(404).json({
                message: 'Property not found'
            });
        }

        const booking = await Booking.findOne({
            property,
            guest: req.user.id,
            status: { $in: ['confirmed', 'completed'] },
            checkOut: { $lte: new Date() }
        });

        if (!booking) {
            return res.status(403).json({
                message: 'You can review only after completing your stay'
            });
        }

        const existingReview = await Review.findOne({
            property,
            guest: req.user.id
        });

        if (existingReview) {
            return res.status(400).json({
                message: 'You have already reviewed this property'
            });
        }

        const review = await Review.create({
            property,
            guest: req.user.id,
            rating,
            comment
        });

        res.status(201).json({
            message: 'Review added successfully',
            review
        });

    } catch (error) {
        res.status(
            error.code === 11000 ? 409 :
            ['ValidationError', 'CastError'].includes(error.name)
                ? 400 : 500
        ).json({
            message: 'Failed to add review'
        });
    }
};

// Get property reviews
const getPropertyReviews = async (req, res) => {
    try {
        const reviews = await Review.find({
            property: req.params.id
        }).populate('guest', 'name')
          .sort({ createdAt: -1 });

        const averageRating = reviews.length
            ? reviews.reduce((sum, review) =>
                sum + review.rating, 0) / reviews.length
            : 0;

        res.status(200).json({
            totalReviews: reviews.length,
            averageRating: Number(averageRating.toFixed(1)),
            reviews
        });

    } catch (error) {
        res.status(error.name === 'CastError' ? 400 : 500).json({
            message: 'Failed to fetch reviews'
        });
    }
};

// Update review
const updateReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);

        if (!review) {
            return res.status(404).json({
                message: 'Review not found'
            });
        }

        if (review.guest.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        if (req.body.rating !== undefined) {
            review.rating = req.body.rating;
        }

        if (req.body.comment !== undefined) {
            review.comment = req.body.comment;
        }

        await review.save();

        res.status(200).json({
            message: 'Review updated successfully',
            review
        });

    } catch (error) {
        res.status(
            ['ValidationError', 'CastError'].includes(error.name)
                ? 400 : 500
        ).json({
            message: 'Failed to update review'
        });
    }
};

// Delete review
const deleteReview = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);

        if (!review) {
            return res.status(404).json({
                message: 'Review not found'
            });
        }

        if (review.guest.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        await review.deleteOne();

        res.status(200).json({
            message: 'Review deleted successfully'
        });

    } catch (error) {
        res.status(error.name === 'CastError' ? 400 : 500).json({
            message: 'Failed to delete review'
        });
    }
};

module.exports = {
    createReview,
    getPropertyReviews,
    updateReview,
    deleteReview
};
