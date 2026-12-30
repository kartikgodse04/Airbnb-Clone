const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({
    path: path.join(__dirname, '../.env')
});

const Property = require('../models/Property');
const ImageAsset = require('../models/ImageAsset');
const cloudinary = require('../config/cloudinary');

const applyChanges = process.argv.includes('--apply');

// Extract Cloudinary public ID

const getPublicId = (image) => {

    try {

        const url = new URL(image);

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

// Register existing images

const registerExistingImages = async () => {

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

        const properties = await Property.find({})
            .select('title host images')
            .lean();

        const assets = new Map();

        let skipped = 0;
        let registered = 0;
        let existingCount = 0;

        // Collect existing Cloudinary images

        for (const property of properties) {

            for (const image of property.images || []) {

                const publicId = getPublicId(image);

                if (!publicId) {

                    if (
                        typeof image === 'string' &&
                        (
                            image.startsWith('/images/') ||
                            image.startsWith('/uploads/')
                        )
                    ) {
                        skipped++;
                        continue;
                    }

                    throw new Error(
                        `Unsupported image in ${property.title}`
                    );
                }

                if (!property.host) {
                    throw new Error(
                        `Host missing: ${property.title}`
                    );
                }

                const owner = property.host.toString();

                const previous = assets.get(publicId);

                if (
                    previous &&
                    (
                        previous.owner !== owner ||
                        previous.url !== image
                    )
                ) {
                    throw new Error(
                        `Image ownership conflict: ${publicId}`
                    );
                }

                assets.set(publicId, {
                    publicId,
                    url: image,
                    owner
                });
            }
        }

        const pendingAssets = [];

        // Verify images before making database changes

        for (const asset of assets.values()) {

            const resource = await cloudinary.api.resource(
                asset.publicId,
                {
                    resource_type: 'image',
                    type: 'upload'
                }
            );

            if (
                resource.format !== 'webp' ||
                resource.secure_url !== asset.url
            ) {
                throw new Error(
                    `Cloudinary verification failed: ${asset.publicId}`
                );
            }

            const existing = await ImageAsset.findOne({
                publicId: asset.publicId
            }).lean();

            if (existing) {

                if (
                    existing.owner.toString() !== asset.owner ||
                    existing.url !== asset.url
                ) {
                    throw new Error(
                        `Ownership conflict: ${asset.publicId}`
                    );
                }

                existingCount++;
                continue;
            }

            pendingAssets.push(asset);
        }

        // Save ownership records only in apply mode

        if (applyChanges) {

            await ImageAsset.createIndexes();

            for (const asset of pendingAssets) {

                await ImageAsset.create(asset);

                registered++;

                console.log(
                    'Registered:',
                    asset.publicId
                );
            }
        }

        console.log('\n========== SUMMARY ==========');

        console.log(
            'Total properties:',
            properties.length
        );

        console.log(
            'Cloudinary images:',
            assets.size
        );

        console.log(
            'Already registered:',
            existingCount
        );

        console.log(
            'Local images skipped:',
            skipped
        );

        console.log(
            'Images to register:',
            pendingAssets.length
        );

        console.log(
            'Newly registered:',
            registered
        );

        console.log(
            applyChanges
                ? 'Migration completed successfully'
                : 'Dry run completed successfully. No records created.'
        );

    } catch (error) {

        console.error(
            'Migration failed:',
            error.message
        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();
    }
};

registerExistingImages();