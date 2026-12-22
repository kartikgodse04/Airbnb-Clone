const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');
const sharp = require('sharp');
const User = require('../models/User');

// Upload directories

const uploadDirectory = path.join(
    __dirname,
    '../uploads'
);

const profileDirectory = path.join(
    uploadDirectory,
    'profiles'
);

// Delete old profile image safely

const deleteProfileFile = async (imagePath) => {

    if (typeof imagePath !== 'string') {
        return;
    }

    const validPath =
        /^\/uploads\/profiles\/[a-f0-9-]{36}\.webp$/i;

    if (!validPath.test(imagePath)) {
        return;
    }

    const filename = path.basename(imagePath);

    const filePath = path.join(
        profileDirectory,
        filename
    );

    try {

        await fs.unlink(filePath);

    } catch (error) {

        if (error.code !== 'ENOENT') {
            console.error(
                'Profile image cleanup error:',
                error.message
            );
        }
    }
};

// Upload property images

const uploadPropertyImages = async (req, res) => {

    const savedFiles = [];

    try {

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                message: 'Please select at least one image'
            });
        }

        await fs.mkdir(uploadDirectory, {
            recursive: true
        });

        const images = [];

        for (const file of req.files) {

            const image = sharp(file.buffer, {
                limitInputPixels: 25000000
            });

            const metadata = await image.metadata();

            if (
                !['jpeg', 'png', 'webp']
                    .includes(metadata.format)
            ) {
                throw new Error('Invalid image format');
            }

            const filename = `${randomUUID()}.webp`;

            const filePath = path.join(
                uploadDirectory,
                filename
            );

            savedFiles.push(filePath);

            await image
                .rotate()
                .resize({
                    width: 1600,
                    height: 1600,
                    fit: 'inside',
                    withoutEnlargement: true
                })
                .webp({
                    quality: 85
                })
                .toFile(filePath);

            images.push(`/uploads/${filename}`);
        }

        res.status(201).json({
            message: 'Images uploaded successfully',
            totalImages: images.length,
            images
        });

    } catch (error) {

        await Promise.allSettled(
            savedFiles.map(file => fs.unlink(file))
        );

        console.error(
            'Upload error:',
            error.message
        );

        res.status(400).json({
            message: 'Unable to process uploaded images'
        });
    }
};

// Upload or replace profile photo

const uploadUserProfileImage = async (req, res) => {

    let savedFile = null;
    let databaseUpdated = false;

    try {

        if (!req.file) {
            return res.status(400).json({
                message: 'Please select a profile image'
            });
        }

        // Find logged-in user

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        // Create profile upload directory

        await fs.mkdir(profileDirectory, {
            recursive: true
        });

        // Generate unique filename

        const filename = `${randomUUID()}.webp`;

        const filePath = path.join(
            profileDirectory,
            filename
        );

        // Validate and process image

        try {

            const image = sharp(req.file.buffer, {
                limitInputPixels: 25000000
            });

            const metadata = await image.metadata();

            if (
                !['jpeg', 'png', 'webp']
                    .includes(metadata.format)
            ) {
                return res.status(400).json({
                    message: 'Invalid profile image format'
                });
            }

            savedFile = filePath;

            await image
                .rotate()
                .resize({
                    width: 500,
                    height: 500,
                    fit: 'inside',
                    withoutEnlargement: true
                })
                .webp({
                    quality: 85
                })
                .toFile(filePath);

        } catch (error) {

            if (savedFile) {
                await fs.unlink(savedFile).catch(() => {});
            }

            return res.status(400).json({
                message: 'Unable to process profile image'
            });
        }

        // Generate profile image URL

        const profileImage =
            `/uploads/profiles/${filename}`;

        // Update database and get previous image

        const previousUser = await User.findOneAndUpdate(
            { _id: req.user.id },
            {
                $set: {
                    profileImage
                }
            },
            {
                new: false,
                runValidators: true
            }
        );

        if (!previousUser) {

            await fs.unlink(savedFile).catch(() => {});

            return res.status(404).json({
                message: 'User not found'
            });
        }

        databaseUpdated = true;

        // Delete previous profile image

        await deleteProfileFile(
            previousUser.profileImage
        );

        res.status(200).json({
            message: 'Profile image uploaded successfully',
            profileImage
        });

    } catch (error) {

        if (savedFile && !databaseUpdated) {

            await fs.unlink(savedFile).catch(() => {});
        }

        console.error(
            'Profile upload error:',
            error.message
        );

        res.status(500).json({
            message: 'Failed to upload profile image'
        });
    }
};

// Remove profile photo

const removeUserProfileImage = async (req, res) => {

    try {

        const previousUser = await User.findOneAndUpdate(
            { _id: req.user.id },
            {
                $set: {
                    profileImage: ''
                }
            },
            {
                new: false,
                runValidators: true
            }
        );

        if (!previousUser) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        // Delete old profile image from storage

        await deleteProfileFile(
            previousUser.profileImage
        );

        res.status(200).json({
            message: 'Profile image removed successfully',
            profileImage: ''
        });

    } catch (error) {

        console.error(
            'Profile image removal error:',
            error.message
        );

        res.status(500).json({
            message: 'Failed to remove profile image'
        });
    }
};

// Export controller functions

module.exports = {
    uploadPropertyImages,
    uploadUserProfileImage,
    removeUserProfileImage
};