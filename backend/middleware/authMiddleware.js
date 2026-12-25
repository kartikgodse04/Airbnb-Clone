const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');

// Verify JWT token

const protect = async (req, res, next) => {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {

        return res.status(401).json({
            message: 'Access denied. Token required'
        });
    }

    let decoded;

    try {

        const token = authHeader.split(' ')[1];

        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

    } catch (error) {

        return res.status(401).json({
            message: 'Invalid or expired token'
        });
    }

    try {

        // Validate user ID

        if (
            !decoded.id ||
            !mongoose.isValidObjectId(decoded.id)
        ) {

            return res.status(401).json({
                message: 'Invalid authentication token'
            });
        }

        // Find current user

        const user = await User.findById(decoded.id)
            .select('role +tokenVersion');

        if (!user) {

            return res.status(401).json({
                message: 'User account not found'
            });
        }

        // Verify token version

        const currentTokenVersion = user.tokenVersion ?? 0;

        if (
            decoded.tokenVersion !== currentTokenVersion
        ) {

            return res.status(401).json({
                message: 'Session expired. Please login again'
            });
        }

        // Verify current user role

        if (decoded.role !== user.role) {

            return res.status(401).json({
                message: 'Account permissions changed. Please login again'
            });
        }

        // Attach authenticated user

        req.user = {
            ...decoded,
            id: user._id.toString(),
            role: user.role,
            tokenVersion: currentTokenVersion
        };

        next();

    } catch (error) {

        return res.status(500).json({
            message: 'Authentication verification failed'
        });
    }
};

// Admin authorization middleware

const adminOnly = async (req, res, next) => {

    try {

        if (!req.user || !req.user.id) {

            return res.status(401).json({
                message: 'Authentication required'
            });
        }

        const user = await User.findById(req.user.id)
            .select('role');

        if (!user) {

            return res.status(401).json({
                message: 'User account not found'
            });
        }

        if (
            user.role !== 'admin' ||
            req.user.role !== 'admin'
        ) {

            return res.status(403).json({
                message: 'Access denied. Admin only'
            });
        }

        next();

    } catch (error) {

        return res.status(500).json({
            message: 'Admin authorization failed'
        });
    }
};

// Export middleware

module.exports = {
    protect,
    adminOnly
};