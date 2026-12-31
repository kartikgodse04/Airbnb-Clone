const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const hostRoutes = require('./routes/hostRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const adminRoutes = require('./routes/adminRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();

// Disable unnecessary server information

app.disable('x-powered-by');

// Allowed frontend origins

const allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    process.env.FRONTEND_URL
]
    .filter(Boolean)
    .map((origin) => origin.replace(/\/+$/, ''));

// CORS configuration

app.use(
    cors({
        origin: (origin, callback) => {

            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(null, false);
        },

        methods: [
            'GET',
            'POST',
            'PUT',
            'PATCH',
            'DELETE',
            'OPTIONS'
        ],

        allowedHeaders: [
            'Content-Type',
            'Authorization'
        ]
    })
);

app.use(express.json());

// Existing local uploaded images

app.use(
    '/uploads',
    express.static(
        path.join(__dirname, 'uploads'),
        {
            setHeaders: (res) => {

                res.setHeader(
                    'X-Content-Type-Options',
                    'nosniff'
                );
            }
        }
    )
);

// Backend health check

app.get('/', (req, res) => {

    res.send('Airbnb Backend is Running');

});

// Ensure database connection before API requests

app.use('/api', async (req, res, next) => {

    try {

        await connectDB();

        return next();

    } catch (error) {

        console.error('MongoDB connection failed');

        return res.status(503).json({
            message: 'Database temporarily unavailable'
        });
    }
});

// API Routes

app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/host', hostRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);

// Handle unknown routes

app.use((req, res) => {

    res.status(404).json({
        message: 'Route not found'
    });

});

// Global error handler

app.use((err, req, res, next) => {

    console.error('Request failed:', err.name);

    if (res.headersSent) {
        return next(err);
    }

    const status = err.status || err.statusCode || 500;

    return res.status(
        status >= 400 && status <= 599 ? status : 500
    ).json({
        message: status === 400
            ? 'Invalid request'
            : 'Request failed'
    });

});

// Start local development server

const PORT = process.env.PORT || 5000;

const startServer = async () => {

    try {

        await connectDB();

        app.listen(PORT, '0.0.0.0', () => {

            console.log(`Server running on port ${PORT}`);

        });

    } catch (error) {

        console.error('Failed to start server');

        process.exit(1);
    }
};

// Run HTTP server only outside Vercel

if (require.main === module && !process.env.VERCEL) {

    startServer();

}

// Export Express app for Vercel

module.exports = app;