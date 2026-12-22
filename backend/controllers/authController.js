const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Format user profile

const formatUser = (user) => {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || '',
        profileImage: user.profileImage || '',
        bio: user.bio || '',
        location: user.location || '',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
    };
};

// Register user

const registerUser = async (req, res) => {

    try {

        const { name, email, password, role } = req.body;

        if (
            typeof name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Please fill all required fields'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters'
            });
        }

        if (Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({
                message: 'Password must not exceed 72 bytes'
            });
        }

        if (role && !['guest', 'host'].includes(role)) {
            return res.status(400).json({
                message: 'Invalid account role'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        const hashedPassword = await bcrypt.hash(
            password,
            10
        );

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: role || 'guest'
        });

        res.status(201).json({
            message: 'Registration successful',
            user: formatUser(user)
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email already registered'
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Invalid registration details'
            });
        }

        res.status(500).json({
            message: 'Registration failed'
        });
    }
};

// Login user

const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Please enter email and password'
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select('+password');

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '1d'
            }
        );

        res.status(200).json({
            message: 'Login successful',
            token,
            user: formatUser(user)
        });

    } catch (error) {

        res.status(500).json({
            message: 'Login failed'
        });
    }
};

// Get logged-in user profile

const getProfile = async (req, res) => {

    try {

        const user = await User.findById(req.user.id)
            .select(
                'name email role phone profileImage bio location createdAt updatedAt'
            );

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        res.status(200).json({
            user: formatUser(user)
        });

    } catch (error) {

        res.status(500).json({
            message: 'Failed to load user profile'
        });
    }
};

// Update user profile

const updateProfile = async (req, res) => {

    try {

        const {
            name,
            phone,
            bio,
            location
        } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        // Validate and update name

        if (name !== undefined) {

            if (
                typeof name !== 'string' ||
                !name.trim()
            ) {
                return res.status(400).json({
                    message: 'Name cannot be empty'
                });
            }

            if (name.trim().length > 100) {
                return res.status(400).json({
                    message: 'Name cannot exceed 100 characters'
                });
            }

            user.name = name.trim();
        }

        // Validate and update phone number

        if (phone !== undefined) {

            if (typeof phone !== 'string') {
                return res.status(400).json({
                    message: 'Invalid phone number'
                });
            }

            const normalizedPhone = phone.trim();

            const phoneRegex = /^(\+?[0-9]{7,15})?$/;

            if (!phoneRegex.test(normalizedPhone)) {
                return res.status(400).json({
                    message: 'Invalid phone number'
                });
            }

            user.phone = normalizedPhone;
        }

        // Validate and update bio

        if (bio !== undefined) {

            if (typeof bio !== 'string') {
                return res.status(400).json({
                    message: 'Invalid bio'
                });
            }

            if (bio.trim().length > 500) {
                return res.status(400).json({
                    message: 'Bio cannot exceed 500 characters'
                });
            }

            user.bio = bio.trim();
        }

        // Validate and update location

        if (location !== undefined) {

            if (typeof location !== 'string') {
                return res.status(400).json({
                    message: 'Invalid location'
                });
            }

            if (location.trim().length > 150) {
                return res.status(400).json({
                    message: 'Location cannot exceed 150 characters'
                });
            }

            user.location = location.trim();
        }

        // Save updated user

        await user.save();

        res.status(200).json({
            message: 'Profile updated successfully',
            user: formatUser(user)
        });

    } catch (error) {

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Invalid profile details'
            });
        }

        res.status(500).json({
            message: 'Failed to update profile'
        });
    }
};

// Change user password

const changePassword = async (req, res) => {

    try {

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        // Validate required fields

        if (
            typeof currentPassword !== 'string' ||
            typeof newPassword !== 'string' ||
            typeof confirmPassword !== 'string' ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                message: 'Please fill all password fields'
            });
        }

        // Validate new password length

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'New password must contain at least 8 characters'
            });
        }

        if (Buffer.byteLength(newPassword, 'utf8') > 72) {
            return res.status(400).json({
                message: 'Password must not exceed 72 bytes'
            });
        }

        // Confirm new password

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: 'New passwords do not match'
            });
        }

        // Find user with password

        const user = await User.findById(
            req.user.id
        ).select('+password');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        // Verify current password

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Current password is incorrect'
            });
        }

        // Prevent using the same password

        const isSamePassword = await bcrypt.compare(
            newPassword,
            user.password
        );

        if (isSamePassword) {
            return res.status(400).json({
                message: 'New password must be different from current password'
            });
        }

        // Hash new password

        const hashedPassword = await bcrypt.hash(
            newPassword,
            10
        );

        user.password = hashedPassword;

        await user.save();

        res.status(200).json({
            message: 'Password changed successfully'
        });

    } catch (error) {

        res.status(500).json({
            message: 'Failed to change password'
        });
    }
};

// Export controller functions

module.exports = {
    registerUser,
    loginUser,
    getProfile,
    updateProfile,
    changePassword
};