
const mongoose = require('mongoose');
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Payment = require('../models/Payment');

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
// GET ALL PROPERTIES WITH SEARCH AND FILTERS
// ==========================================

const getAllProperties = async (req, res) => {

    try {

        const {
            search = '',
            category = 'all',
            availability = 'all',
            page = '1',
            limit = '10'
        } = req.query;

        // Validate query parameters

        if (
            typeof search !== 'string' ||
            typeof category !== 'string' ||
            typeof availability !== 'string' ||
            typeof page !== 'string' ||
            typeof limit !== 'string'
        ) {
            return res.status(400).json({
                message: 'Invalid query parameters'
            });
        }

        // Validate availability filter

        const allowedAvailability = [
            'all',
            'available',
            'unavailable'
        ];

        if (!allowedAvailability.includes(availability)) {
            return res.status(400).json({
                message: 'Invalid availability filter'
            });
        }

        // Validate pagination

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

        // Filter by property availability

        if (availability === 'available') {
            filter.isAvailable = true;
        }

        if (availability === 'unavailable') {
            filter.isAvailable = { $ne: true };
        }

        // Filter by category

        const categoryText = category.trim();

        if (
            categoryText.length === 0 ||
            categoryText.length > 100
        ) {
            return res.status(400).json({
                message: 'Invalid property category'
            });
        }

        if (categoryText.toLowerCase() !== 'all') {

            const escapedCategory = categoryText.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            filter.category = {
                $regex: `^${escapedCategory}$`,
                $options: 'i'
            };

        }

        // Search by title or location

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
                    title: {
                        $regex: escapedSearch,
                        $options: 'i'
                    }
                },

                {
                    location: {
                        $regex: escapedSearch,
                        $options: 'i'
                    }
                }

            ];

        }

        // Calculate pagination

        const skip = (currentPage - 1) * pageSize;

        // Fetch properties, matching count and categories

        const [
            properties,
            totalProperties,
            categories
        ] = await Promise.all([

            Property.find(filter)
                .select(
                    '_id title description location price category images amenities maxGuests bedrooms bathrooms host isAvailable createdAt updatedAt'
                )
                .populate({
                    path: 'host',
                    select: '_id name email role profileImage'
                })
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(pageSize)
                .lean(),

            Property.countDocuments(filter),

            Property.distinct('category')

        ]);

        // Return response

        res.status(200).json({

            message: 'Properties fetched successfully',

            properties,

            categories: categories
                .filter(item =>
                    typeof item === 'string' &&
                    item.trim() !== ''
                )
                .sort((a, b) => a.localeCompare(b)),

            pagination: {

                totalProperties,

                currentPage,

                limit: pageSize,

                totalPages: Math.ceil(
                    totalProperties / pageSize
                )

            }

        });

    } catch (error) {

        console.error('Admin get properties error:', error);

        res.status(500).json({
            message: 'Failed to fetch properties'
        });

    }

};

// ==========================================
// GET ALL BOOKINGS WITH SEARCH,
// BOOKING STATUS AND PAYMENT FILTERS
// ==========================================

const getAllBookings = async (req, res) => {

    try {

        const {
            search = '',
            status = 'all',
            paymentStatus = 'all',
            page = '1',
            limit = '10'
        } = req.query;

        // Validate query parameters

        if (
            typeof search !== 'string' ||
            typeof status !== 'string' ||
            typeof paymentStatus !== 'string' ||
            typeof page !== 'string' ||
            typeof limit !== 'string'
        ) {
            return res.status(400).json({
                message: 'Invalid query parameters'
            });
        }

        // Allowed booking statuses

        const allowedStatuses = [
            'all',
            'pending',
            'confirmed',
            'completed',
            'cancelled'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid booking status'
            });
        }

        // Allowed payment statuses

        const allowedPaymentStatuses = [
            'all',
            'unpaid',
            'paid',
            'failed',
            'refunded',
            'unknown'
        ];

        if (!allowedPaymentStatuses.includes(paymentStatus)) {
            return res.status(400).json({
                message: 'Invalid payment status'
            });
        }

        // Validate pagination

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

        // Filter by booking status

        if (status !== 'all') {
            filter.status = status;
        }

        // Filter by payment status

        if (paymentStatus === 'unknown') {

            filter.paymentStatus = null;

        } else if (paymentStatus !== 'all') {

            filter.paymentStatus = paymentStatus;

        }

        // Validate search text

        const searchText = search.trim();

        if (searchText.length > 100) {
            return res.status(400).json({
                message: 'Search must not exceed 100 characters'
            });
        }

        // Search bookings

        if (searchText) {

            const escapedSearch = searchText.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            const searchRegex = {
                $regex: escapedSearch,
                $options: 'i'
            };

            // Find matching guests, hosts and payments

            const [
                guestIds,
                hostIds,
                paymentBookingIds
            ] = await Promise.all([

                User.distinct('_id', {
                    role: 'guest',
                    $or: [
                        { name: searchRegex },
                        { email: searchRegex }
                    ]
                }),

                User.distinct('_id', {
                    role: 'host',
                    $or: [
                        { name: searchRegex },
                        { email: searchRegex }
                    ]
                }),

                Payment.distinct('booking', {
                    transactionId: searchRegex
                })

            ]);

            // Find matching properties

            const propertyIds = await Property.distinct(
                '_id',
                {
                    $or: [
                        { title: searchRegex },
                        { location: searchRegex },
                        { host: { $in: hostIds } }
                    ]
                }
            );

            // Search conditions

            filter.$or = [

                {
                    guest: {
                        $in: guestIds
                    }
                },

                {
                    property: {
                        $in: propertyIds
                    }
                },

                {
                    _id: {
                        $in: paymentBookingIds
                    }
                }

            ];

            // Search by booking ID

            if (/^[a-fA-F0-9]{24}$/.test(searchText)) {

                filter.$or.push({
                    _id: searchText
                });

            }

        }

        // Calculate pagination

        const skip = (currentPage - 1) * pageSize;

        // Fetch bookings and payment details

        const [bookings, totalBookings] = await Promise.all([

            Booking.find(filter)

                .select(
                    '_id property guest checkIn checkOut guests totalPrice status paymentStatus payment createdAt updatedAt'
                )

                // Guest information

                .populate({
                    path: 'guest',
                    select: '_id name email phone profileImage'
                })

                // Property and host information

                .populate({
                    path: 'property',
                    select:
                        '_id title location category price images host maxGuests',

                    populate: {
                        path: 'host',
                        select: '_id name email profileImage'
                    }
                })

                // Payment information

                .populate({
                    path: 'payment',
                    select:
                        '_id amount currency provider transactionId status paidAt refundedAt createdAt updatedAt'
                })

                .sort({
                    createdAt: -1,
                    _id: -1
                })

                .skip(skip)
                .limit(pageSize)
                .lean(),

            Booking.countDocuments(filter)

        ]);

        // Format payment details

        const formattedBookings = bookings.map(booking => {

            return {

                ...booking,

                paymentStatus:
                    booking.paymentStatus || 'unknown',

                payment: booking.payment
                    ? {
                        ...booking.payment,

                        amountInRupees:
                            booking.payment.amount / 100,

                        simulated:
                            booking.payment.provider === 'mock'
                    }
                    : null

            };

        });

        // Return response

        res.status(200).json({

            message: 'Bookings fetched successfully',

            bookings: formattedBookings,

            pagination: {

                totalBookings,

                currentPage,

                limit: pageSize,

                totalPages: Math.ceil(
                    totalBookings / pageSize
                )

            }

        });

    } catch (error) {

        console.error('Admin get bookings error:', error);

        res.status(500).json({
            message: 'Failed to fetch bookings'
        });

    }

};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getDashboardStats,
    getAllUsers,
    getAllProperties,
    getAllBookings
};
