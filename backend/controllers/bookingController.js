const Booking = require('../models/Booking');
const Property = require('../models/Property');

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

        if (!property || !checkIn || !checkOut ||
            !Number.isInteger(guests) || guests < 1) {
            return res.status(400).json({
                message: 'Please enter valid booking details'
            });
        }

        const selectedProperty = await Property.findById(property);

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
            isNaN(startDate.getTime()) ||
            isNaN(endDate.getTime()) ||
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

        // Check existing bookings
        const existingBooking = await Booking.findOne({
            property,
            status: {
                $in: ['pending', 'confirmed']
            },
            checkIn: { $lt: endDate },
            checkOut: { $gt: startDate }
        });

        if (existingBooking) {
            return res.status(409).json({
                message: 'Property already booked for these dates'
            });
        }

        // Calculate total price
        const nights = Math.ceil(
            (endDate - startDate) / (1000 * 60 * 60 * 24)
        );

        const totalPrice = nights * selectedProperty.price;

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
            ['ValidationError', 'CastError'].includes(error.name)
                ? 400 : 500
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
        }).populate('property');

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
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                message: 'Booking not found'
            });
        }

        if (booking.guest.toString() !== req.user.id) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        if (booking.status === 'cancelled') {
            return res.status(400).json({
                message: 'Booking already cancelled'
            });
        }

        booking.status = 'cancelled';

        await booking.save();

        res.status(200).json({
            message: 'Booking cancelled successfully',
            booking
        });

    } catch (error) {
        res.status(error.name === 'CastError' ? 400 : 500).json({
            message: 'Failed to cancel booking'
        });
    }
};

module.exports = {
    createBooking,
    getMyBookings,
    cancelBooking
};