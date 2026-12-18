const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

const getHostDashboard = async (req, res) => {
    try {
        if (req.user.role !== 'host') {
            return res.status(403).json({
                message: 'Only hosts can access this dashboard'
            });
        }

        const properties = await Property.find({
            host: req.user.id
        });

        const propertyIds = properties.map(
            property => property._id
        );

        const bookings = await Booking.find({
            property: { $in: propertyIds }
        });

        const reviews = await Review.find({
            property: { $in: propertyIds }
        });

        const completedBookings = bookings.filter(
            booking => booking.status === 'completed'
        );

        const activeBookings = bookings.filter(
            booking => booking.status === 'confirmed'
        );

        const cancelledBookings = bookings.filter(
            booking => booking.status === 'cancelled'
        );

        const totalEarnings = completedBookings.reduce(
            (total, booking) => total + booking.totalPrice,
            0
        );

        const averageRating = reviews.length > 0
            ? reviews.reduce(
                (total, review) => total + review.rating,
                0
            ) / reviews.length
            : 0;

        res.status(200).json({
            totalProperties: properties.length,
            totalBookings: bookings.length,
            activeBookings: activeBookings.length,
            completedBookings: completedBookings.length,
            cancelledBookings: cancelledBookings.length,
            totalEarnings,
            totalReviews: reviews.length,
            averageRating: Number(averageRating.toFixed(1))
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch host dashboard',
            error: error.message
        });
    }
};

module.exports = { getHostDashboard };