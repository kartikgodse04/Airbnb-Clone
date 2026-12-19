const mongoose = require('mongoose');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

// Get host dashboard statistics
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

        const pendingBookings = bookings.filter(
            booking => booking.status === 'pending'
        );

        const activeBookings = bookings.filter(
            booking => booking.status === 'confirmed'
        );

        const completedBookings = bookings.filter(
            booking => booking.status === 'completed'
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
            pendingBookings: pendingBookings.length,
            activeBookings: activeBookings.length,
            completedBookings: completedBookings.length,
            cancelledBookings: cancelledBookings.length,
            totalEarnings,
            totalReviews: reviews.length,
            averageRating: Number(averageRating.toFixed(1))
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch host dashboard'
        });
    }
};

// Get properties belonging to logged-in host
const getHostProperties = async (req, res) => {
    try {
        if (req.user.role !== 'host') {
            return res.status(403).json({
                message: 'Only hosts can access properties'
            });
        }

        const properties = await Property.find({
            host: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json(properties);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch host properties'
        });
    }
};

// Get all bookings for host properties
const getHostBookings = async (req, res) => {
    try {
        if (req.user.role !== 'host') {
            return res.status(403).json({
                message: 'Only hosts can access bookings'
            });
        }

        const properties = await Property.find({
            host: req.user.id
        }).select('_id');

        const propertyIds = properties.map(
            property => property._id
        );

        const bookings = await Booking.find({
            property: { $in: propertyIds }
        })
            .populate(
                'property',
                'title location images price'
            )
            .populate('guest', 'name email')
            .sort({ createdAt: -1 });

        res.status(200).json(bookings);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch host bookings'
        });
    }
};

// Update booking status
const updateBookingStatus = async (req, res) => {
    try {
        if (req.user.role !== 'host') {
            return res.status(403).json({
                message: 'Only hosts can update bookings'
            });
        }

        const { status } = req.body;

        const allowedStatuses = [
            'confirmed',
            'cancelled',
            'completed'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid booking status'
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Invalid booking ID'
            });
        }

        const booking = await Booking.findById(
            req.params.id
        ).populate('property', 'host isAvailable');

        if (!booking) {
            return res.status(404).json({
                message: 'Booking not found'
            });
        }

        if (
            !booking.property ||
            booking.property.host.toString() !== req.user.id
        ) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        const transitions = {
            pending: ['confirmed', 'cancelled'],
            confirmed: ['cancelled', 'completed'],
            cancelled: [],
            completed: []
        };

        if (!transitions[booking.status]?.includes(status)) {
            return res.status(400).json({
                message: 'This status change is not allowed'
            });
        }

        const now = new Date();

        if (status === 'confirmed') {
            if (!booking.property.isAvailable) {
                return res.status(400).json({
                    message: 'Property is unavailable'
                });
            }

            if (booking.checkOut <= now) {
                return res.status(400).json({
                    message: 'Booking dates have expired'
                });
            }
        }

        if (
            status === 'completed' &&
            booking.checkOut > now
        ) {
            return res.status(400).json({
                message: 'Stay cannot be completed before checkout'
            });
        }

        if (
            status === 'cancelled' &&
            booking.status === 'confirmed' &&
            booking.checkOut <= now
        ) {
            return res.status(400).json({
                message: 'Past stays cannot be cancelled'
            });
        }

        const updatedBooking = await Booking.findOneAndUpdate(
            {
                _id: booking._id,
                status: booking.status
            },
            {
                $set: { status }
            },
            {
                new: true,
                runValidators: true
            }
        )
            .populate(
                'property',
                'title location images price'
            )
            .populate('guest', 'name email');

        if (!updatedBooking) {
            return res.status(409).json({
                message: 'Booking has changed. Please refresh.'
            });
        }

        res.status(200).json({
            message: `Booking ${status} successfully`,
            booking: updatedBooking
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to update booking status'
        });
    }
};

module.exports = {
    getHostDashboard,
    getHostProperties,
    getHostBookings,
    updateBookingStatus
};