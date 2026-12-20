const multer = require('multer');

const storage = multer.memoryStorage();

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

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    }
});

const uploadImages = (req, res, next) => {

    console.log('Content-Type:', req.headers['content-type']);

    upload.array('images', 5)(req, res, (error) => {

        if (error) {
            console.error('Multer Error:', error.message);

            return res.status(400).json({
                message: error.message
            });
        }

        console.log('Received Files:', req.files?.length || 0);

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

module.exports = { uploadImages };