const mongoose = require('mongoose');

const imageAssetSchema = new mongoose.Schema({

    publicId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        immutable: true
    },

    url: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        immutable: true
    },

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        immutable: true
    }

}, {
    timestamps: true
});

imageAssetSchema.index({
    owner: 1,
    createdAt: 1
});

module.exports = mongoose.model(
    'ImageAsset',
    imageAssetSchema
);