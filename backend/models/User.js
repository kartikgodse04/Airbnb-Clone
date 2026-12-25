const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    role: {
        type: String,
        enum: ['guest', 'host', 'admin'],
        default: 'guest'
    },

    phone: {
        type: String,
        trim: true,
        default: '',
        match: [/^(\+?[0-9]{7,15})?$/, 'Invalid phone number']
    },

    profileImage: {
        type: String,
        default: ''
    },

    bio: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ''
    },

    location: {
        type: String,
        trim: true,
        maxlength: 150,
        default: ''
    },

    resetPasswordToken: {
        type: String,
        default: null,
        select: false
    },

    resetPasswordExpires: {
        type: Date,
        default: null,
        select: false
    },

    tokenVersion: {
        type: Number,
        default: 0,
        min: 0,
        select: false
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);