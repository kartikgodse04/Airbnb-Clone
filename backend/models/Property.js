const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    category: {
        type: String,
        required: true
    },
    images: [{
        type: String
    }],
    amenities: [{
        type: String
    }],
    maxGuests: {
        type: Number,
        required: true,
        min: 1
    },
    bedrooms: {
        type: Number,
        min: 0,
        default: 1
    },
    bathrooms: {
        type: Number,
        min: 0,
        default: 1
    },
    host: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isAvailable: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Property', propertySchema);