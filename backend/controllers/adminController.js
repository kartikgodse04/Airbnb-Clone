const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// Get admin dashboard statistics

const getDashboardStats = async (req, res) => {

    try {

        const [
            totalUsers,
            totalGuests,
            totalHosts,
            totalAdmins,
            totalProperties,
            availableProperties,
            totalBookings,
            pendingBookings,
            confirmedBookings,
            completedBookings,
            cancelledBookings,
            totalReviews
        ] = await Promise.all([

            User.countDocuments(),
            User.countDocuments({ role: 'guest' }),
            User.countDocuments({ role: 'host' }),
            User.countDocuments({ role: 'admin' }),

            Property.countDocuments(),
            Property.countDocuments({ isAvailable: true }),

            Booking.countDocuments(),
            Booking.countDocuments({ status: 'pending' }),
            Booking.countDocuments({ status: 'confirmed' }),
            Booking.countDocuments({ status: 'completed' }),
            Booking.countDocuments({ status: 'cancelled' }),

            Review.countDocuments()

        ]);

        res.status(200).json({

            message: 'Dashboard statistics fetched successfully',

            stats: {

                totalUsers,
                totalGuests,
                totalHosts,
                totalAdmins,
                totalProperties,
                availableProperties,

                unavailableProperties:
                    totalProperties - availableProperties,

                totalBookings,
                pendingBookings,
                confirmedBookings,
                completedBookings,
                cancelledBookings,
                totalReviews

            }

        });

    } catch (error) {

        console.error('Admin dashboard error:', error);

        res.status(500).json({
            message: 'Failed to fetch dashboard statistics'
        });

    }
};

module.exports = {
    getDashboardStats
};