require('dotenv').config();

const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs/promises');

const cloudinary = require('../config/cloudinary');
const Property = require('../models/Property');

const migrateImages = async () => {

    try {

        await mongoose.connect(process.env.MONGO_URI);

        console.log('MongoDB connected successfully');

        const properties = await Property.find({
            images: /^\/uploads\//
        });

        console.log(
            'Properties requiring migration:',
            properties.length
        );

        let migratedCount = 0;

        for (const property of properties) {

            console.log('\nProperty:', property.title);

            const originalImages = [...property.images];
            const updatedImages = [];

            for (const image of originalImages) {

                if (!image.startsWith('/uploads/')) {

                    updatedImages.push(image);
                    continue;
                }

                const validPath =
                    /^\/uploads\/[a-f0-9-]{36}\.webp$/i;

                if (!validPath.test(image)) {
                    throw new Error('Invalid local image path');
                }

                const filename = path.basename(image);

                const filePath = path.join(
                    __dirname,
                    '../uploads',
                    filename
                );

                await fs.access(filePath);

                console.log('Uploading:', filename);

                const result = await cloudinary.uploader.upload(
                    filePath,
                    {
                        resource_type: 'image',
                        public_id:
                            `airbnb/properties/${path.parse(filename).name}`,
                        overwrite: false
                    }
                );

                if (!result.secure_url) {
                    throw new Error('Cloudinary URL not received');
                }

                updatedImages.push(result.secure_url);

                console.log('Uploaded successfully');
            }

            const result = await Property.updateOne(
                {
                    _id: property._id,
                    images: originalImages
                },
                {
                    $set: {
                        images: updatedImages
                    }
                },
                {
                    runValidators: true
                }
            );

            if (result.matchedCount !== 1) {
                throw new Error(
                    'Property changed during migration'
                );
            }

            migratedCount += originalImages.filter(
                image => image.startsWith('/uploads/')
            ).length;

            console.log('Database updated successfully');
        }

        console.log('\nMigration completed successfully');
        console.log('Total images migrated:', migratedCount);

    } catch (error) {

        console.error(
            'Migration failed:',
            error.error?.message ||
            error.message ||
            'Unknown error'
        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

        console.log('MongoDB disconnected');
    }
};

migrateImages();