const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const Payment = require('../models/Payment');


// Validate date format
const isValidDate = (value) => {
    if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(value);

    return (
        !isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
};

// Create booking
const createBooking = async (req, res) => {
    try {
        if (req.user.role !== 'guest') {
            return res.status(403).json({
                message: 'Only guests can book properties'
            });
        }

        const {
            property,
            checkIn,
            checkOut,
            guests
        } = req.body;

        if (
            !property ||
            !mongoose.isValidObjectId(property) ||
            !isValidDate(checkIn) ||
            !isValidDate(checkOut) ||
            !Number.isInteger(guests) ||
            guests < 1
        ) {
            return res.status(400).json({
                message: 'Please enter valid booking details'
            });
        }

        const selectedProperty =
            await Property.findById(property);

        if (!selectedProperty) {
            return res.status(404).json({
                message: 'Property not found'
            });
        }

        if (!selectedProperty.isAvailable) {
            return res.status(400).json({
                message: 'Property is not available'
            });
        }

        const startDate = new Date(checkIn);
        const endDate = new Date(checkOut);

        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        if (
            startDate < today ||
            endDate <= startDate
        ) {
            return res.status(400).json({
                message: 'Invalid booking dates'
            });
        }

        if (guests > selectedProperty.maxGuests) {
            return res.status(400).json({
                message: 'Maximum guest limit exceeded'
            });
        }

        // Prevent overlapping bookings
        const existingBooking = await Booking.findOne({
            property,
            status: {
                $in: ['pending', 'confirmed']
            },
            checkIn: {
                $lt: endDate
            },
            checkOut: {
                $gt: startDate
            }
        });

        if (existingBooking) {
            return res.status(409).json({
                message: 'Property already booked for these dates'
            });
        }

        // Calculate total nights
        const nights = Math.ceil(
            (endDate - startDate) /
            (1000 * 60 * 60 * 24)
        );

        const totalPrice =
            nights * selectedProperty.price;

        const booking = await Booking.create({
            property,
            guest: req.user.id,
            checkIn: startDate,
            checkOut: endDate,
            guests,
            totalPrice
        });

        res.status(201).json({
            message: 'Booking created successfully',
            booking
        });

    } catch (error) {
        console.error(error.message);

        res.status(
            ['ValidationError', 'CastError']
                .includes(error.name)
                ? 400
                : 500
        ).json({
            message: 'Failed to create booking'
        });
    }
};

// Get guest bookings
const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({
            guest: req.user.id
        })
            .populate('property')
            .sort({ createdAt: -1 });

        res.status(200).json(bookings);

    } catch (error) {
        res.status(500).json({
            message: 'Failed to fetch bookings'
        });
    }
};

// Cancel booking

// Cancel booking with mock refund
const cancelBooking = async (req, res) => {

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
            message: 'Invalid booking ID'
        });
    }

    let session;

    try {

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {

            const booking = await Booking
                .findById(id)
                .session(session);

            if (!booking) {
                throw Object.assign(
                    new Error('Booking not found'),
                    { statusCode: 404 }
                );
            }

            if (
                booking.guest.toString() !==
                req.user.id.toString()
            ) {
                throw Object.assign(
                    new Error('Access denied'),
                    { statusCode: 403 }
                );
            }

            if (booking.status === 'cancelled') {
                throw Object.assign(
                    new Error('Booking already cancelled'),
                    { statusCode: 400 }
                );
            }

            if (booking.status === 'completed') {
                throw Object.assign(
                    new Error('Completed bookings cannot be cancelled'),
                    { statusCode: 400 }
                );
            }

            if (booking.checkOut <= new Date()) {
                throw Object.assign(
                    new Error('Expired bookings cannot be cancelled'),
                    { statusCode: 400 }
                );
            }

            let refund = null;

            if (booking.paymentStatus === 'paid') {

                const payment = await Payment.findOne({
                    _id: booking.payment,
                    booking: booking._id,
                    guest: booking.guest,
                    status: 'success'
                }).session(session);

                if (!payment) {
                    throw Object.assign(
                        new Error('Valid payment record not found'),
                        { statusCode: 409 }
                    );
                }

                if (payment.provider !== 'mock') {
                    throw Object.assign(
                        new Error('Real payment refunds are not supported'),
                        { statusCode: 409 }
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

            booking.status = 'cancelled';

            await booking.save({ session });

            result = {
                booking,
                refund
            };

        });

        return res.status(200).json({
            message: result.refund
                ? 'Booking cancelled and mock refund successful'
                : 'Booking cancelled successfully',

            booking: result.booking,
            refund: result.refund
        });

    } catch (error) {

        console.error(
            'Cancellation error:',
            error.message
        );

        return res.status(
            error.statusCode || 500
        ).json({
            message: error.statusCode
                ? error.message
                : 'Failed to cancel booking'
        });

    } finally {

        if (session) {
            await session.endSession();
        }

    }
};

// Get property availability
const getPropertyAvailability = async (req, res) => {
    try {
        const { propertyId } = req.params;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                message: 'Invalid property ID'
            });
        }

        const property = await Property.findById(
            propertyId
        ).select('isAvailable');

        if (!property) {
            return res.status(404).json({
                message: 'Property not found'
            });
        }

        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);

        // Fetch active booking date ranges
        const bookings = await Booking.find({
            property: propertyId,

            status: {
                $in: ['pending', 'confirmed']
            },

            checkOut: {
                $gt: today
            }

        })
            .select('checkIn checkOut -_id')
            .sort({ checkIn: 1 })
            .lean();

        const blockedRanges = bookings.map(
            booking => ({
                checkIn: booking.checkIn
                    .toISOString()
                    .slice(0, 10),

                checkOut: booking.checkOut
                    .toISOString()
                    .slice(0, 10)
            })
        );

        res.status(200).json({
            propertyId,
            isAvailable: property.isAvailable,
            totalBlockedRanges: blockedRanges.length,
            blockedRanges
        });

    } catch (error) {
        console.error(
            'Availability error:',
            error.message
        );

        res.status(500).json({
            message: 'Failed to fetch property availability'
        });
    }
};

module.exports = {
    createBooking,
    getMyBookings,
    cancelBooking,
    getPropertyAvailability
};