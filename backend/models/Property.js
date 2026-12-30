const mongoose = require('mongoose');

// Validate Cloudinary property image URL

const isCloudinaryImage = (image) => {

    try {

        const url = new URL(image);

        const cloudName =
            process.env.CLOUDINARY_CLOUD_NAME;

        if (!cloudName) {
            return false;
        }

        const prefix =
            `/${cloudName}/image/upload/`;

        if (
            url.origin !== 'https://res.cloudinary.com' ||
            url.username ||
            url.password ||
            url.search ||
            url.hash ||
            !url.pathname.startsWith(prefix)
        ) {
            return false;
        }

        const assetPath = url.pathname.slice(
            prefix.length
        );

        return /^(?:v\d+\/)?airbnb\/properties\/[a-f0-9-]{36}\.webp$/i
            .test(assetPath);

    } catch (error) {

        return false;
    }
};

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

    images: {
        type: [String],
        required: true,
        castNonArrays: false,

        validate: [
            {
                validator: function (images) {

                    return (
                        Array.isArray(images) &&
                        images.length >= 1 &&
                        images.length <= 5
                    );
                },

                message:
                    'Property must contain 1 to 5 images'
            },

            {
                validator: function (images) {

                    return (
                        new Set(images).size === images.length
                    );
                },

                message:
                    'Duplicate images are not allowed'
            },

            {
                validator: function (images) {

                    return images.every(image =>

                        typeof image === 'string' &&
                        image.trim() !== '' &&
                        image === image.trim() &&

                        (
                            /^\/images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(image) ||

                            /^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/i.test(image) ||

                            isCloudinaryImage(image)
                        )
                    );
                },

                message: 'Invalid image path'
            }
        ]
    },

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

module.exports = mongoose.model(
    'Property',
    propertySchema
);