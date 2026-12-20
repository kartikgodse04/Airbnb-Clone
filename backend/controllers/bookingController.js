const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Property = require('../models/Property');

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
const cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(
            req.params.id
        );

        if (!booking) {
            return res.status(404).json({
                message: 'Booking not found'
            });
        }

        if (
            booking.guest.toString() !== req.user.id
        ) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({
                message: 'Booking already cancelled'
            });
        }

        if (booking.status === 'completed') {
            return res.status(400).json({
                message: 'Completed bookings cannot be cancelled'
            });
        }

        booking.status = 'cancelled';

        await booking.save();

        res.status(200).json({
            message: 'Booking cancelled successfully',
            booking
        });

    } catch (error) {
        res.status(
            error.name === 'CastError' ? 400 : 500
        ).json({
            message: 'Failed to cancel booking'
        });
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