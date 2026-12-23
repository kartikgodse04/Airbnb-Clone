
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// ==========================================
// GET ADMIN DASHBOARD STATISTICS
// ==========================================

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

// ==========================================
// GET ALL USERS WITH SEARCH AND FILTERS
// ==========================================

const getAllUsers = async (req, res) => {

    try {

        const {
            search = '',
            role = 'all',
            page = '1',
            limit = '10'
        } = req.query;

        // Validate query parameters

        if (
            typeof search !== 'string' ||
            typeof role !== 'string' ||
            typeof page !== 'string' ||
            typeof limit !== 'string'
        ) {
            return res.status(400).json({
                message: 'Invalid query parameters'
            });
        }

        const allowedRoles = [
            'all',
            'guest',
            'host',
            'admin'
        ];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                message: 'Invalid user role'
            });
        }

        const currentPage = Number(page);
        const pageSize = Number(limit);

        if (
            !Number.isSafeInteger(currentPage) ||
            currentPage < 1 ||
            currentPage > 100000 ||
            !Number.isSafeInteger(pageSize) ||
            pageSize < 1 ||
            pageSize > 100
        ) {
            return res.status(400).json({
                message: 'Invalid pagination parameters'
            });
        }

        const filter = {};

        // Filter users by role

        if (role !== 'all') {
            filter.role = role;
        }

        // Search users by name or email

        const searchText = search.trim();

        if (searchText.length > 100) {
            return res.status(400).json({
                message: 'Search must not exceed 100 characters'
            });
        }

        if (searchText) {

            const escapedSearch = searchText.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            filter.$or = [

                {
                    name: {
                        $regex: escapedSearch,
                        $options: 'i'
                    }
                },

                {
                    email: {
                        $regex: escapedSearch,
                        $options: 'i'
                    }
                }

            ];

        }

        const skip = (currentPage - 1) * pageSize;

        // Fetch users and total matching records

        const [users, totalUsers] = await Promise.all([

            User.find(filter)
                .select(
                    '_id name email role phone profileImage location createdAt updatedAt'
                )
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(pageSize)
                .lean(),

            User.countDocuments(filter)

        ]);

        res.status(200).json({

            message: 'Users fetched successfully',

            users,

            pagination: {

                totalUsers,

                currentPage,

                limit: pageSize,

                totalPages: Math.ceil(
                    totalUsers / pageSize
                )

            }

        });

    } catch (error) {

        console.error('Admin get users error:', error);

        res.status(500).json({
            message: 'Failed to fetch users'
        });

    }

};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getDashboardStats,
    getAllUsers
};