const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({
    path: path.join(__dirname, '../.env')
});

const Property = require('../models/Property');
const User = require('../models/User');
const ImageAsset = require('../models/ImageAsset');

const cloudinary = require('../config/cloudinary');

const {
    getCloudinaryPublicId
} = require('../utils/validateImages');

const applyChanges = process.argv.includes('--apply');

// Protect recently uploaded images for 24 hours

const minimumAge = 24 * 60 * 60 * 1000;

const cleanupUnusedImages = async () => {

    try {

        if (
            !process.env.MONGO_URI ||
            !process.env.CLOUDINARY_CLOUD_NAME
        ) {
            throw new Error('Missing environment configuration');
        }

        await mongoose.connect(process.env.MONGO_URI, {
            autoCreate: false,
            autoIndex: false
        });

        console.log('MongoDB connected successfully');

        console.log(
            applyChanges
                ? 'MODE: APPLY CHANGES'
                : 'MODE: DRY RUN'
        );

        // Get all properties, including unavailable ones

        const properties = await Property.find({})
            .select('images')
            .lean();

        const users = await User.find({})
            .select('profileImage')
            .lean();

        const usedImages = new Set();

        const usedPublicIds = new Set();

        // Collect property image references

        for (const property of properties) {

            for (const image of property.images || []) {

                usedImages.add(image);

                const publicId =
                    getCloudinaryPublicId(image);

                if (publicId) {

                    usedPublicIds.add(publicId);

                } else if (
                    typeof image !== 'string' ||
                    (
                        !image.startsWith('/images/') &&
                        !image.startsWith('/uploads/')
                    )
                ) {

                    throw new Error(
                        'Unsupported property image found. Cleanup stopped.'
                    );
                }
            }
        }

        // Protect images referenced by user profiles

        for (const user of users) {

            if (user.profileImage) {

                usedImages.add(user.profileImage);

                const publicId =
                    getCloudinaryPublicId(user.profileImage);

                if (publicId) {
                    usedPublicIds.add(publicId);
                }
            }
        }

        // Get registered image assets

        const assets = await ImageAsset.find({}).lean();

        const cutoff = Date.now() - minimumAge;

        let usedCount = 0;
        let recentCount = 0;
        let invalidCount = 0;
        let deletedCount = 0;

        const unusedImages = [];

        for (const asset of assets) {

            // Validate Cloudinary asset

            if (
                getCloudinaryPublicId(asset.url) !== asset.publicId
            ) {

                invalidCount++;
                continue;
            }

            // Protect images currently in use

            if (
                usedImages.has(asset.url) ||
                usedPublicIds.has(asset.publicId)
            ) {

                usedCount++;
                continue;
            }

            // Protect recent uploads

            const createdAt =
                new Date(asset.createdAt).getTime();

            if (
                !Number.isFinite(createdAt) ||
                createdAt > cutoff
            ) {

                recentCount++;
                continue;
            }

            unusedImages.push(asset);
        }

        console.log('\n========== UNUSED IMAGES ==========');

        for (const asset of unusedImages) {

            console.log(asset.publicId);

            // Dry run does not delete anything

            if (!applyChanges) {
                continue;
            }

            // Recheck database references

            const propertyExists = await Property.exists({
                images: asset.url
            });

            const userExists = await User.exists({
                profileImage: asset.url
            });

            if (propertyExists || userExists) {

                console.log('Skipped: Image is in use');

                continue;
            }

            // Delete image from Cloudinary

            const result = await cloudinary.uploader.destroy(
                asset.publicId,
                {
                    resource_type: 'image',
                    invalidate: true
                }
            );

            if (
                !['ok', 'not found'].includes(result.result)
            ) {

                throw new Error(
                    `Unable to delete image: ${asset.publicId}`
                );
            }

            // Remove ownership record

            await ImageAsset.deleteOne({
                _id: asset._id,
                publicId: asset.publicId,
                url: asset.url
            });

            deletedCount++;

            console.log('Deleted:', asset.publicId);
        }

        console.log('\n========== SUMMARY ==========');

        console.log('Total registered images:', assets.length);

        console.log('Images in use:', usedCount);

        console.log('Recent uploads protected:', recentCount);

        console.log('Invalid records skipped:', invalidCount);

        console.log('Unused images eligible:', unusedImages.length);

        console.log('Images deleted:', deletedCount);

        console.log(
            applyChanges
                ? 'Cleanup completed successfully'
                : 'Dry run completed successfully. No images deleted.'
        );

    } catch (error) {

        console.error(
            'Cleanup failed:',
            error.message
        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();
    }
};

cleanupUnusedImages();