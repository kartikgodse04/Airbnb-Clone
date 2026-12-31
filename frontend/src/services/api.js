import axios from 'axios';

const API_URL = (
    import.meta.env.VITE_API_URL ||
    'http://127.0.0.1:5000/api'
).replace(/\/+$/, '');

const api = axios.create({
    baseURL: API_URL
});

// ==========================================
// IMAGE UPLOAD CONFIGURATION
// ==========================================

const MAX_UPLOAD_BYTES = 3500000;
const MAX_ORIGINAL_FILE_BYTES = 5 * 1024 * 1024;

const allowedImageTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

const getValueBytes = (value) => {

    return typeof value === 'string'
        ? new TextEncoder().encode(value).length
        : value.size;
};

// ==========================================
// LOAD IMAGE
// ==========================================

const loadImage = (file) => {

    const objectUrl = URL.createObjectURL(file);

    return new Promise((resolve, reject) => {

        const image = new Image();

        image.onload = () => {

            resolve({ image, objectUrl });
        };

        image.onerror = () => {

            URL.revokeObjectURL(objectUrl);

            reject(
                new Error('Unable to read selected image')
            );
        };

        image.src = objectUrl;
    });
};

// ==========================================
// ENCODE IMAGE
// ==========================================

const encodeImage = (canvas, quality) => {

    return new Promise((resolve, reject) => {

        canvas.toBlob((blob) => {

            if (
                !blob ||
                !allowedImageTypes.includes(blob.type)
            ) {
                return reject(
                    new Error('Unable to compress image')
                );
            }

            resolve(blob);

        }, 'image/webp', quality);
    });
};

// ==========================================
// COMPRESS IMAGE
// ==========================================

const compressImage = async (
    file,
    maxBytes,
    maxDimension
) => {

    // Preserve original image if already within limit

    if (file.size <= maxBytes) {
        return file;
    }

    const { image, objectUrl } = await loadImage(file);

    const canvas = document.createElement('canvas');

    try {

        const context = canvas.getContext('2d');

        if (
            !context ||
            !image.naturalWidth ||
            !image.naturalHeight
        ) {
            throw new Error(
                'Unable to process selected image'
            );
        }

        const initialScale = Math.min(
            1,
            maxDimension / Math.max(
                image.naturalWidth,
                image.naturalHeight
            )
        );

        let width = Math.max(
            1,
            Math.round(image.naturalWidth * initialScale)
        );

        let height = Math.max(
            1,
            Math.round(image.naturalHeight * initialScale)
        );

        const qualities = [
            0.85,
            0.75,
            0.65,
            0.55
        ];

        // Reduce quality first, then image dimensions

        for (let attempt = 0; attempt < 6; attempt++) {

            canvas.width = width;
            canvas.height = height;

            context.drawImage(
                image,
                0,
                0,
                width,
                height
            );

            for (const quality of qualities) {

                const blob = await encodeImage(
                    canvas,
                    quality
                );

                if (blob.size <= maxBytes) {

                    const extension =
                        blob.type === 'image/webp'
                            ? 'webp'
                            : blob.type === 'image/jpeg'
                                ? 'jpg'
                                : 'png';

                    const baseName =
                        (file.name || 'image')
                            .replace(/\.[^.]+$/, '');

                    return new File(
                        [blob],
                        `${baseName}.${extension}`,
                        {
                            type: blob.type
                        }
                    );
                }
            }

            width = Math.max(
                1,
                Math.floor(width * 0.8)
            );

            height = Math.max(
                1,
                Math.floor(height * 0.8)
            );
        }

        throw new Error(
            'Image is too large after compression'
        );

    } finally {

        URL.revokeObjectURL(objectUrl);

        canvas.width = 1;
        canvas.height = 1;
    }
};

// ==========================================
// PREPARE IMAGE UPLOAD
// ==========================================

const prepareUpload = async (formData, isProfile) => {

    const fieldName = isProfile
        ? 'profileImage'
        : 'images';

    const maxFiles = isProfile ? 1 : 5;

    const maxDimension = isProfile ? 500 : 1600;

    const entries = Array.from(formData.entries());

    const files = entries
        .filter(([key, value]) =>
            key === fieldName &&
            value instanceof Blob
        )
        .map(([, value]) => value);

    // Validate image count

    if (files.length < 1 || files.length > maxFiles) {

        throw new Error(
            isProfile
                ? 'Please select one profile image'
                : 'Please select 1 to 5 property images'
        );
    }

    // Preserve existing image validation

    for (const file of files) {

        if (!allowedImageTypes.includes(file.type)) {

            throw new Error(
                'Only JPG, PNG and WEBP images are allowed'
            );
        }

        if (file.size > MAX_ORIGINAL_FILE_BYTES) {

            throw new Error(
                'Each image must not exceed 5 MB'
            );
        }
    }

    // Calculate total upload size

    const totalBytes = entries.reduce(
        (total, [, value]) => {
            return total + getValueBytes(value);
        },
        0
    );

    // No compression needed for smaller uploads

    if (totalBytes <= MAX_UPLOAD_BYTES) {

        return formData;
    }

    const otherBytes = entries
        .filter(([key, value]) =>
            !(
                key === fieldName &&
                value instanceof Blob
            )
        )
        .reduce(
            (total, [, value]) => {
                return total + getValueBytes(value);
            },
            0
        );

    const maxBytesPerImage = Math.floor(
        (MAX_UPLOAD_BYTES - otherBytes) / files.length
    );

    if (maxBytesPerImage < 1) {

        throw new Error('Upload is too large');
    }

    // Prepare compressed images

    const prepared = new FormData();

    for (const [key, value] of entries) {

        if (
            key === fieldName &&
            value instanceof Blob
        ) {

            const compressed = await compressImage(
                value,
                maxBytesPerImage,
                maxDimension
            );

            prepared.append(
                key,
                compressed,
                compressed.name
            );

        } else {

            prepared.append(key, value);
        }
    }

    // Final upload size validation

    const preparedBytes = Array.from(prepared.values())
        .reduce(
            (total, value) => {
                return total + getValueBytes(value);
            },
            0
        );

    if (preparedBytes > MAX_UPLOAD_BYTES) {

        throw new Error(
            'Upload is too large after compression'
        );
    }

    return prepared;
};

// ==========================================
// API REQUEST INTERCEPTOR
// ==========================================

api.interceptors.request.use(

    async (config) => {

        // Attach authentication token

        const token = localStorage.getItem('token');

        if (token) {

            config.headers.Authorization = `Bearer ${token}`;
        }

        // Compress only property and profile image uploads

        const uploadPath = (config.url || '')
            .replace(/\/+$/, '');

        if (
            config.data instanceof FormData &&
            config.method?.toLowerCase() === 'post' &&
            ['/uploads', '/uploads/profile'].includes(uploadPath)
        ) {

            config.data = await prepareUpload(
                config.data,
                uploadPath === '/uploads/profile'
            );
        }

        return config;
    },

    (error) => {

        return Promise.reject(error);
    }
);

export default api;