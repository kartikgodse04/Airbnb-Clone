const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({

    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Property',
        required: true
    },

    guest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    checkIn: {
        type: Date,
        required: true
    },

    checkOut: {
        type: Date,
        required: true
    },

    guests: {
        type: Number,
        required: true,
        min: 1
    },

    totalPrice: {
        type: Number,
        required: true,
        min: 0
    },

    status: {
        type: String,
        enum: [
            'pending',
            'confirmed',
            'cancelled',
            'completed'
        ],
        default: 'pending'
    },

    // Payment status
    paymentStatus: {
        type: String,
        enum: [
            'unpaid',
            'paid',
            'failed',
            'refunded'
        ],
        default: 'unpaid'
    },

    // Reference to payment record
    payment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Payment',
        default: null
    }

}, {
    timestamps: true
});

// Index for availability and booking queries
bookingSchema.index({
    property: 1,
    status: 1,
    checkIn: 1,
    checkOut: 1
});

module.exports = mongoose.model(
    'Booking',
    bookingSchema
);