const path = require('path');
const fs = require('fs/promises');

const validateImages = async (images) => {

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

    for (const image of images) {

        if (
            typeof image !== 'string' ||
            image.trim() === '' ||
            image !== image.trim()
        ) {
            return 'Invalid image path';
        }

        if (uniqueImages.has(image)) {
            return 'Duplicate images are not allowed';
        }

        uniqueImages.add(image);

        const uploadedImagePattern =
            /^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/i;

        const localImagePattern =
            /^\/images\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

        let filePath;

        if (uploadedImagePattern.test(image)) {

            filePath = path.join(
                __dirname,
                '../uploads',
                path.basename(image)
            );

        } else if (localImagePattern.test(image)) {

            filePath = path.join(
                __dirname,
                '../../frontend/public/images',
                path.basename(image)
            );

        } else {

            return 'Invalid or unsupported image path';

        }

        try {

            const file = await fs.stat(filePath);

            if (!file.isFile()) {
                return 'Invalid image file';
            }

        } catch (error) {

            if (
                error.code === 'ENOENT' ||
                error.code === 'ENOTDIR'
            ) {
                return `Image file not found: ${image}`;
            }

            throw error;

        }

    }

    return null;
};

module.exports = { validateImages };