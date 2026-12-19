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
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('Booking', bookingSchema);