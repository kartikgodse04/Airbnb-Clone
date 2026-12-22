const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token

const protect = (req, res, next) => {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {

        return res.status(401).json({
            message: 'Access denied. Token required'
        });
    }

    try {

        const token = authHeader.split(' ')[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            message: 'Invalid or expired token'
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