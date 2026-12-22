const multer = require('multer');

const storage = multer.memoryStorage();

// Allowed image types

const fileFilter = (req, file, cb) => {

    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        return cb(
            new Error('Only JPG, PNG and WEBP images are allowed')
        );
    }

    cb(null, true);
};

// Property images configuration

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    }
});

// Profile image configuration

const profileUpload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    }
});

// Upload multiple property images

const uploadImages = (req, res, next) => {

    console.log(
        'Content-Type:',
        req.headers['content-type']
    );

    upload.array('images', 5)(req, res, (error) => {

        if (error) {

            console.error('Multer Error:', error.message);

            return res.status(400).json({
                message: error.message
            });
        }

        console.log(
            'Received Files:',
            req.files?.length || 0
        );

        console.log(
            'File Details:',
            req.files?.map(file => ({
                name: file.originalname,
                type: file.mimetype,
                size: file.size
            }))
        );

        next();
    });
};

// Upload single profile image

const uploadProfileImage = (req, res, next) => {

    profileUpload.single('profileImage')(
        req,
        res,
        (error) => {

            if (error) {

                if (error.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({
                        message: 'Profile image must not exceed 5 MB'
                    });
                }

                if (
                    error.code === 'LIMIT_FILE_COUNT' ||
                    error.code === 'LIMIT_UNEXPECTED_FILE'
                ) {
                    return res.status(400).json({
                        message: 'Only one profile image is allowed using the profileImage field'
                    });
                }

                return res.status(400).json({
                    message: error.message
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    message: 'Please select a profile image'
                });
            }

            next();
        }
    );
};

// Export middleware functions

module.exports = {
    uploadImages,
    uploadProfileImage
};