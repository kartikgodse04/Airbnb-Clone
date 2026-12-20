const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');
const sharp = require('sharp');

const uploadDirectory = path.join(
    __dirname,
    '../uploads'
);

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

        console.error('Upload error:', error.message);

        res.status(400).json({
            message: 'Unable to process uploaded images'
        });
    }
};

module.exports = { uploadPropertyImages };