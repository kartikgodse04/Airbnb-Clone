
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({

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

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: Number.isInteger
    },

    comment: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    }

}, {
    timestamps: true
});

reviewSchema.index(
    { property: 1, guest: 1 },
    { unique: true }
);

module.exports = mongoose.model('Review', reviewSchema);
