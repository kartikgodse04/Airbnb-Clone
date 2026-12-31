const mongoose = require('mongoose');

let connectionPromise = null;

const connectDB = async () => {

    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI is not configured');
    }

    // Reuse existing database connection
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    // Prevent multiple simultaneous connections
    if (!connectionPromise) {

        connectionPromise = mongoose.connect(
            process.env.MONGO_URI,
            {
                serverSelectionTimeoutMS: 10000,
                maxPoolSize: 5
            }
        ).then(() => {

            console.log('MongoDB connected successfully');

            return mongoose.connection;

        }).finally(() => {

            connectionPromise = null;

        });
    }

    return connectionPromise;
};

module.exports = connectDB;