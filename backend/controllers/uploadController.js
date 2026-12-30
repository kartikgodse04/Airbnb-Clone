const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');
const sharp = require('sharp');

const User = require('../models/User');
const ImageAsset = require('../models/ImageAsset');

require('dotenv').config();

const cloudinary = require('../config/cloudinary');

// Local profile directory

const profileDirectory = path.join(
    __dirname,
    '../uploads/profiles'
);

// Process and compress image

const processImage = async (buffer, size) => {

    const image = sharp(buffer, {
        limitInputPixels: 25000000
    });

    const metadata = await image.metadata();

    if (
        !['jpeg', 'png', 'webp']
            .includes(metadata.format)
    ) {
        throw new Error('Invalid image format');
    }

    return image
        .rotate()
        .resize({
            width: size,
            height: size,
            fit: 'inside',
            withoutEnlargement: true
        })
        .webp({
            quality: 85
        })
        .toBuffer();
};

// Upload image to Cloudinary

const uploadToCloudinary = (buffer, folder) => {

    return new Promise((resolve, reject) => {

        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: 'image',
                public_id: `${folder}/${randomUUID()}`,
                format: 'webp',
                overwrite: false
            },
            (error, result) => {

                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        stream.end(buffer);
    });
};

// Delete Cloudinary image safely

const deleteCloudinaryImage = async (publicId) => {

    try {

        const result = await cloudinary.uploader.destroy(
            publicId,
            {
                resource_type: 'image',
                invalidate: true
            }
        );

        return ['ok', 'not found'].includes(result.result);

    } catch (error) {

        console.error('Cloudinary cleanup failed');

        return false;
    }
};

// Delete previous profile image

const deleteProfileImage = async (imagePath) => {

    if (typeof imagePath !== 'string' || !imagePath) {
        return;
    }

    const localPattern =
        /^\/uploads\/profiles\/[a-f0-9-]{36}\.webp$/i;

    // Delete old local profile image

    if (localPattern.test(imagePath)) {

        try {

            await fs.unlink(
                path.join(
                    profileDirectory,
                    path.basename(imagePath)
                )
            );

        } catch (error) {

            if (error.code !== 'ENOENT') {
                console.error('Local image cleanup failed');
            }
        }

        return;
    }

    // Delete Cloudinary profile image

    try {

        const url = new URL(imagePath);

        const prefix =
            `/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;

        if (
            url.origin !== 'https://res.cloudinary.com' ||
            url.username ||
            url.password ||
            url.search ||
            url.hash ||
            !url.pathname.startsWith(prefix)
        ) {
            return;
        }

        const assetPath = url.pathname
            .slice(prefix.length)
            .replace(/^v\d+\//, '');

        const validPattern =
            /^airbnb\/profiles\/[a-f0-9-]{36}\.webp$/i;

        if (!validPattern.test(assetPath)) {
            return;
        }

        const publicId = assetPath.replace(/\.webp$/, '');

        await deleteCloudinaryImage(publicId);

    } catch (error) {

        console.error('Profile image cleanup failed');
    }
};

// Upload property images

const uploadPropertyImages = async (req, res) => {

    const uploadedImages = [];

    try {

        // Only hosts can upload property images

        if (req.user?.role !== 'host') {

            return res.status(403).json({
                message: 'Only hosts can upload property images'
            });
        }

        if (!req.files || req.files.length === 0) {

            return res.status(400).json({
                message: 'Please select at least one image'
            });
        }

        if (req.files.length > 5) {

            return res.status(400).json({
                message: 'Maximum 5 images are allowed'
            });
        }

        const processedImages = [];

        // Validate all images before uploading

        try {

            for (const file of req.files) {

                const buffer = await processImage(
                    file.buffer,
                    1600
                );

                processedImages.push(buffer);
            }

        } catch (error) {

            return res.status(400).json({
                message: 'Invalid or unsupported image'
            });
        }

        // Upload images and register ownership

        for (const buffer of processedImages) {

            const result = await uploadToCloudinary(
                buffer,
                'airbnb/properties'
            );

            uploadedImages.push(result);

            // Save image ownership in MongoDB

            await ImageAsset.create({

                publicId: result.public_id,

                url: result.secure_url,

                owner: req.user.id

            });
        }

        const images = uploadedImages.map(
            image => image.secure_url
        );

        return res.status(201).json({
            message: 'Images uploaded successfully',
            totalImages: images.length,
            images
        });

    } catch (error) {

        // Clean up images without ownership records.
        // Registered images remain available for safe cleanup.

        await Promise.allSettled(

            uploadedImages.map(async image => {

                try {

                    const registered = await ImageAsset.exists({
                        publicId: image.public_id
                    });

                    if (!registered) {

                        await deleteCloudinaryImage(
                            image.public_id
                        );
                    }

                } catch (cleanupError) {

                    console.error(
                        'Unable to verify image ownership for cleanup'
                    );
                }
            })
        );

        console.error('Property image upload failed');

        return res.status(500).json({
            message: 'Failed to upload property images'
        });
    }
};

// Upload or replace profile photo

const uploadUserProfileImage = async (req, res) => {

    let uploadedImage = null;
    let databaseUpdated = false;

    try {

        if (!req.file) {

            return res.status(400).json({
                message: 'Please select a profile image'
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {

            return res.status(404).json({
                message: 'User not found'
            });
        }

        let buffer;

        try {

            buffer = await processImage(
                req.file.buffer,
                500
            );

        } catch (error) {

            return res.status(400).json({
                message: 'Unable to process profile image'
            });
        }

        uploadedImage = await uploadToCloudinary(
            buffer,
            'airbnb/profiles'
        );

        const profileImage = uploadedImage.secure_url;

        // Update database and retrieve previous photo

        const previousUser = await User.findOneAndUpdate(
            {
                _id: req.user.id
            },
            {
                $set: {
                    profileImage
                }
            },
            {
                returnDocument: 'before',
                runValidators: true
            }
        );

        if (!previousUser) {

            await deleteCloudinaryImage(
                uploadedImage.public_id
            );

            return res.status(404).json({
                message: 'User not found'
            });
        }

        databaseUpdated = true;

        // Delete previous profile photo

        await deleteProfileImage(
            previousUser.profileImage
        );

        return res.status(200).json({
            message: 'Profile image uploaded successfully',
            profileImage
        });

    } catch (error) {

        if (uploadedImage && !databaseUpdated) {

            await deleteCloudinaryImage(
                uploadedImage.public_id
            );
        }

        console.error('Profile image upload failed');

        return res.status(500).json({
            message: 'Failed to upload profile image'
        });
    }
};

// Remove profile photo

const removeUserProfileImage = async (req, res) => {

    try {

        const previousUser = await User.findOneAndUpdate(
            {
                _id: req.user.id
            },
            {
                $set: {
                    profileImage: ''
                }
            },
            {
                returnDocument: 'before',
                runValidators: true
            }
        );

        if (!previousUser) {

            return res.status(404).json({
                message: 'User not found'
            });
        }

        await deleteProfileImage(
            previousUser.profileImage
        );

        return res.status(200).json({
            message: 'Profile image removed successfully',
            profileImage: ''
        });

    } catch (error) {

        console.error('Profile image removal failed');

        return res.status(500).json({
            message: 'Failed to remove profile image'
        });
    }
};

module.exports = {
    uploadPropertyImages,
    uploadUserProfileImage,
    removeUserProfileImage
};