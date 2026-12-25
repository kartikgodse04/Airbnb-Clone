const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({

    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking',
        required: true
    },

    guest: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    amount: {
        type: Number,
        required: true,
        min: 0,
        validate: {
            validator: Number.isSafeInteger,
            message: 'Amount must be an integer in paise'
        }
    },

    currency: {
        type: String,
        enum: ['INR'],
        default: 'INR'
    },

    provider: {
        type: String,
        enum: ['mock', 'razorpay'],
        default: 'mock'
    },

    transactionId: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    status: {
        type: String,
        enum: [
            'pending',
            'success',
            'failed',
            'refunded'
        ],
        default: 'pending'
    },

    paidAt: {
        type: Date,
        default: null
    },

    refundedAt: {
        type: Date,
        default: null
    }

}, {
    timestamps: true
});

// Prevent multiple successful payments for one booking
paymentSchema.index(
    { booking: 1 },
    {
        unique: true,
        partialFilterExpression: {
            status: 'success'
        }
    }
);

// Index for guest payment history
paymentSchema.index({
    guest: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    'Payment',
    paymentSchema
);