
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Payment = require('../models/Payment');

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

        // Calculate earnings from paid completed bookings
        const totalEarnings = completedBookings
            .filter(
                booking => booking.paymentStatus === 'paid'
            )
            .reduce(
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
        console.error(error.message);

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

// Create an error with HTTP status
const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Update booking status with payment validation
const updateBookingStatus = async (req, res) => {

    let session;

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

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {

            const booking = await Booking.findById(
                req.params.id
            ).session(session);

            if (!booking) {
                throw createError(
                    'Booking not found',
                    404
                );
            }

            const property = await Property.findById(
                booking.property
            )
                .select('host isAvailable')
                .session(session);

            // Verify property ownership
            if (
                !property ||
                property.host.toString() !==
                req.user.id.toString()
            ) {
                throw createError(
                    'Access denied',
                    403
                );
            }

            const transitions = {
                pending: ['confirmed', 'cancelled'],
                confirmed: ['cancelled', 'completed'],
                cancelled: [],
                completed: []
            };

            if (
                !transitions[booking.status]?.includes(status)
            ) {
                throw createError(
                    'This status change is not allowed',
                    400
                );
            }

            const now = new Date();

            // Validate booking confirmation
            if (status === 'confirmed') {

                if (!property.isAvailable) {
                    throw createError(
                        'Property is unavailable',
                        400
                    );
                }

                if (booking.checkOut <= now) {
                    throw createError(
                        'Booking dates have expired',
                        400
                    );
                }
            }

            // Validate booking completion
            if (
                status === 'completed' &&
                booking.checkOut > now
            ) {
                throw createError(
                    'Stay cannot be completed before checkout',
                    400
                );
            }

            // Prevent cancellation of expired confirmed stays
            if (
                status === 'cancelled' &&
                booking.status === 'confirmed' &&
                booking.checkOut <= now
            ) {
                throw createError(
                    'Past stays cannot be cancelled',
                    400
                );
            }

            let payment = null;

            // Verify payment record for paid bookings
            if (booking.paymentStatus === 'paid') {

                payment = await Payment.findOne({
                    _id: booking.payment,
                    booking: booking._id,
                    guest: booking.guest,
                    status: 'success'
                }).session(session);

                if (!payment) {
                    throw createError(
                        'Valid payment record not found',
                        409
                    );
                }

                if (
                    payment.amount !==
                    Math.round(booking.totalPrice * 100)
                ) {
                    throw createError(
                        'Payment amount mismatch',
                        409
                    );
                }
            }

            // Require successful payment before confirmation
            // or completion
            if (
                ['confirmed', 'completed'].includes(status) &&
                (
                    booking.paymentStatus !== 'paid' ||
                    !payment
                )
            ) {
                throw createError(
                    'Booking payment must be completed first',
                    400
                );
            }

            let refund = null;

            // Process refund when host cancels paid booking
            if (
                status === 'cancelled' &&
                booking.paymentStatus === 'paid'
            ) {

                if (payment.provider !== 'mock') {
                    throw createError(
                        'Real payment refunds are not supported',
                        409
                    );
                }

                payment.status = 'refunded';
                payment.refundedAt = new Date();

                await payment.save({ session });

                booking.paymentStatus = 'refunded';

                refund = {
                    transactionId: payment.transactionId,
                    amount: payment.amount,
                    currency: payment.currency,
                    status: payment.status,
                    refundedAt: payment.refundedAt,
                    simulated: true
                };
            }

            // Update booking inside the transaction
            booking.status = status;

            await booking.save({ session });

            result = {
                booking: booking.toObject(),
                refund
            };

        });

        // Populate response after successful transaction
        const updatedBooking = await Booking.populate(
            result.booking,
            [
                {
                    path: 'property',
                    select: 'title location images price'
                },
                {
                    path: 'guest',
                    select: 'name email'
                }
            ]
        );

        return res.status(200).json({
            message: result.refund
                ? 'Booking cancelled and mock refund successful'
                : `Booking ${status} successfully`,

            booking: updatedBooking,
            refund: result.refund
        });

    } catch (error) {

        console.error(
            'Host booking update error:',
            error.message
        );

        return res.status(
            error.statusCode || 500
        ).json({
            message: error.statusCode
                ? error.message
                : 'Failed to update booking status'
        });

    } finally {

        if (session) {
            await session.endSession();
        }

    }
};

module.exports = {
    getHostDashboard,
    getHostProperties,
    getHostBookings,
    updateBookingStatus
};
