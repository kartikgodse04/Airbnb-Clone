import api from '../services/api';

const backendURL = new URL(
    api.defaults.baseURL
).origin;

export const getImageUrl = (image) => {
    if (!image) {
        return '/images/villa.jpg';
    }

    if (image.startsWith('/uploads/')) {
        return `${backendURL}${image}`;
    }

    return image;
};