
const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

const Payment = require('../models/Payment');
const Booking = require('../models/Booking');

const createMockPayment = async (req, res) => {

    if (req.user.role !== 'guest') {
        return res.status(403).json({
            message: 'Only guests can make payments'
        });
    }

    const { bookingId } = req.body || {};

    if (!mongoose.isValidObjectId(bookingId)) {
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
                .findById(bookingId)
                .session(session);

            if (!booking) {
                throw Object.assign(
                    new Error('Booking not found'),
                    { statusCode: 404 }
                );
            }

            if (booking.guest.toString() !== req.user.id.toString()) {
                throw Object.assign(
                    new Error('You cannot pay for this booking'),
                    { statusCode: 403 }
                );
            }

            if (booking.paymentStatus === 'paid') {
                throw Object.assign(
                    new Error('Booking is already paid'),
                    { statusCode: 409 }
                );
            }

            if (booking.status !== 'pending') {
                throw Object.assign(
                    new Error('Only pending bookings can be paid'),
                    { statusCode: 400 }
                );
            }

            if (booking.paymentStatus === 'refunded') {
                throw Object.assign(
                    new Error('Refunded bookings cannot be paid again'),
                    { statusCode: 400 }
                );
            }

            if (booking.checkOut <= new Date()) {
                throw Object.assign(
                    new Error('Booking has expired'),
                    { statusCode: 400 }
                );
            }

            const amount = Math.round(
                booking.totalPrice * 100
            );

            if (!Number.isSafeInteger(amount) || amount <= 0) {
                throw Object.assign(
                    new Error('Invalid payment amount'),
                    { statusCode: 400 }
                );
            }

            const transactionId = `MOCK_${randomUUID()}`;

            const [payment] = await Payment.create(
                [{
                    booking: booking._id,
                    guest: req.user.id,
                    amount,
                    currency: 'INR',
                    provider: 'mock',
                    transactionId,
                    status: 'success',
                    paidAt: new Date()
                }],
                { session }
            );

            booking.paymentStatus = 'paid';
            booking.payment = payment._id;

            await booking.save({ session });

            result = {
                payment,
                booking
            };

        });

        return res.status(201).json({
            message: 'Mock payment successful',
            simulated: true,
            payment: result.payment,
            booking: result.booking
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Payment already exists for this booking'
            });
        }

        if (error.statusCode) {
            return res.status(error.statusCode).json({
                message: error.message
            });
        }

        console.error(
            'Mock payment error:',
            error.message
        );

        return res.status(500).json({
            message: 'Payment processing failed'
        });

    } finally {

        if (session) {
            await session.endSession();
        }

    }

};

module.exports = {
    createMockPayment
};
