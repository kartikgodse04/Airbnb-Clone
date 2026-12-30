const mongoose = require('mongoose');
const ImageAsset = require('../models/ImageAsset');

// Get valid Cloudinary public ID

const getCloudinaryPublicId = (image) => {

    try {

        const url = new URL(image);

        const cloudName =
            process.env.CLOUDINARY_CLOUD_NAME;

        if (!cloudName) {
            return null;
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
            return null;
        }

        const assetPath = url.pathname
            .slice(prefix.length)
            .replace(/^v\d+\//, '');

        const pattern =
            /^airbnb\/properties\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/i;

        if (!pattern.test(assetPath)) {
            return null;
        }

        return assetPath.replace(/\.webp$/, '');

    } catch (error) {

        return null;
    }
};

// Validate property images and ownership

const validateImages = async (
    images,
    ownerId,
    existingImages = []
) => {

    if (!mongoose.isValidObjectId(ownerId)) {
        return 'Invalid image owner';
    }

    if (!Array.isArray(images)) {
        return 'Images must be an array';
    }

    if (images.length < 1) {
        return 'At least one property image is required';
    }

    if (images.length > 5) {
        return 'Maximum 5 property images are allowed';
    }

    const uniqueImages = new Set();

    const cloudinaryIds = new Set();

    const previousImages = new Set(
        existingImages
    );

    for (const image of images) {

        // Validate image string

        if (
            typeof image !== 'string' ||
            image.trim() === '' ||
            image !== image.trim()
        ) {
            return 'Invalid image path';
        }

        // Prevent duplicate images

        if (uniqueImages.has(image)) {
            return 'Duplicate images are not allowed';
        }

        uniqueImages.add(image);

        // Cloudinary image validation

        const publicId = getCloudinaryPublicId(image);

        if (publicId) {

            if (cloudinaryIds.has(publicId)) {
                return 'Duplicate images are not allowed';
            }

            cloudinaryIds.add(publicId);

            // Verify image ownership

            const asset = await ImageAsset.findOne({

                publicId,

                url: image,

                owner: ownerId

            }).lean();

            if (!asset) {

                return 'Image is not registered or does not belong to your account';
            }

            // Verify image exists in Cloudinary

            const cloudinary =
                require('../config/cloudinary');

            try {

                const resource =
                    await cloudinary.api.resource(
                        publicId,
                        {
                            resource_type: 'image',
                            type: 'upload'
                        }
                    );

                if (
                    resource.format !== 'webp' ||
                    resource.secure_url !== image
                ) {
                    return 'Invalid Cloudinary image';
                }

            } catch (error) {

                const status =
                    error.error?.http_code ||
                    error.http_code;

                if (Number(status) === 404) {
                    return 'Cloudinary image not found';
                }

                throw new Error(
                    'Unable to verify Cloudinary image'
                );
            }

            continue;
        }

        // Preserve existing legacy images

        const localImagePattern =
            /^\/images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

        const uploadedImagePattern =
            /^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/i;

        if (
            localImagePattern.test(image) ||
            uploadedImagePattern.test(image)
        ) {

            if (!previousImages.has(image)) {

                return 'Please upload new images using the image uploader';
            }

            continue;
        }

        return 'Invalid or unsupported image path';
    }

    return null;
};

module.exports = {
    validateImages,
    getCloudinaryPublicId
};