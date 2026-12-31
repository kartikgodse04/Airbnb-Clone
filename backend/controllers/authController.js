const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// ==========================================
// FORMAT USER PROFILE
// ==========================================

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

// ==========================================
// REGISTER USER
// ==========================================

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

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: role || 'guest',
            tokenVersion: 0
        });

        return res.status(201).json({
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

        return res.status(500).json({
            message: 'Registration failed'
        });
    }
};

// ==========================================
// LOGIN USER
// ==========================================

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
        }).select('+password +tokenVersion');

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

        // Generate JWT with current token version

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
                tokenVersion: user.tokenVersion ?? 0
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: '1d'
            }
        );

        return res.status(200).json({
            message: 'Login successful',
            token,
            user: formatUser(user)
        });

    } catch (error) {

        return res.status(500).json({
            message: 'Login failed'
        });
    }
};

// ==========================================
// GET LOGGED-IN USER PROFILE
// ==========================================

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

        return res.status(200).json({
            user: formatUser(user)
        });

    } catch (error) {

        return res.status(500).json({
            message: 'Failed to load user profile'
        });
    }
};

// ==========================================
// UPDATE USER PROFILE
// ==========================================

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

        await user.save();

        return res.status(200).json({
            message: 'Profile updated successfully',
            user: formatUser(user)
        });

    } catch (error) {

        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Invalid profile details'
            });
        }

        return res.status(500).json({
            message: 'Failed to update profile'
        });
    }
};

// ==========================================
// CHANGE USER PASSWORD
// ==========================================

const changePassword = async (req, res) => {

    try {

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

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

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'New password must contain at least 8 characters'
            });
        }

        if (Buffer.byteLength(newPassword, 'utf8') > 72) {
            return res.status(400).json({
                message: 'New password must not exceed 72 bytes'
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: 'New passwords do not match'
            });
        }

        const user = await User.findById(
            req.user.id
        ).select('+password +tokenVersion');

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        // Verify current session

        if (
            (user.tokenVersion ?? 0) !== req.user.tokenVersion
        ) {
            return res.status(401).json({
                message: 'Session expired. Please login again'
            });
        }

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Current password is incorrect'
            });
        }

        const isSamePassword = await bcrypt.compare(
            newPassword,
            user.password
        );

        if (isSamePassword) {
            return res.status(400).json({
                message: 'New password must be different from current password'
            });
        }

        const hashedPassword = await bcrypt.hash(
            newPassword,
            10
        );

        // Support existing users without tokenVersion

        const currentVersion = user.tokenVersion ?? 0;

        const versionFilter = currentVersion === 0
            ? {
                $or: [
                    { tokenVersion: 0 },
                    { tokenVersion: { $exists: false } }
                ]
            }
            : {
                tokenVersion: currentVersion
            };

        // Update password and invalidate existing sessions

        const updatedUser = await User.updateOne(
            {
                _id: user._id,
                password: user.password,
                ...versionFilter
            },
            {
                $set: {
                    password: hashedPassword,
                    resetPasswordToken: null,
                    resetPasswordExpires: null
                },

                $inc: {
                    tokenVersion: 1
                }
            }
        );

        if (updatedUser.matchedCount !== 1) {
            return res.status(409).json({
                message: 'Password or session has changed. Please login again'
            });
        }

        return res.status(200).json({
            message: 'Password changed successfully. Please login again.',
            requiresLogin: true
        });

    } catch (error) {

        return res.status(500).json({
            message: 'Failed to change password'
        });
    }
};

// ==========================================
// BREVO EMAIL API
// ==========================================

// Escape HTML special characters

const escapeHtml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Send email using Brevo HTTPS API

const sendBrevoEmail = async ({
    to,
    subject,
    text,
    resetUrl
}) => {

    const safeText = escapeHtml(text.trim());

    const safeLink = escapeHtml(resetUrl);

    const htmlContent =
        '<html><body><div style="font-family:Arial,sans-serif;line-height:1.6">' +
        safeText
            .replace(
                safeLink,
                () => `<a href="${safeLink}">${safeLink}</a>`
            )
            .replace(/\r?\n/g, '<br>') +
        '</div></body></html>';

    const response = await fetch(
        'https://api.brevo.com/v3/smtp/email',
        {
            method: 'POST',

            headers: {
                'api-key': process.env.BREVO_API_KEY,
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },

            body: JSON.stringify({

                sender: {
                    email: process.env.BREVO_SENDER_EMAIL,
                    name: process.env.BREVO_SENDER_NAME ||
                        'Student Project'
                },

                to: [
                    {
                        email: to
                    }
                ],

                subject,

                textContent: text.trim(),

                htmlContent
            }),

            signal: AbortSignal.timeout(20000)
        }
    );

    if (!response.ok) {

        // Never log credentials or password reset links

        console.error(
            'Brevo email API returned HTTP status:',
            response.status
        );

        throw new Error('Email provider rejected request');
    }
};

// ==========================================
// FORGOT PASSWORD
// ==========================================

const forgotPassword = async (req, res) => {

    const successMessage =
        'If an account exists with this email, a password reset link will be sent.';

    try {

        const { email } = req.body || {};

        if (
            typeof email !== 'string' ||
            !email.trim() ||
            email.trim().length > 254
        ) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }

        const normalizedEmail =
            email.trim().toLowerCase();

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Please enter a valid email address'
            });
        }

        // Check Brevo configuration

        if (
            !process.env.BREVO_API_KEY ||
            !process.env.BREVO_SENDER_EMAIL ||
            !process.env.FRONTEND_URL
        ) {
            return res.status(503).json({
                message: 'Password reset service is currently unavailable'
            });
        }

        // Generate secure random reset token

        const resetToken = crypto
            .randomBytes(32)
            .toString('hex');

        // Hash token before saving in MongoDB

        const hashedToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Token expires after 15 minutes

        const resetExpires = new Date(
            Date.now() + 15 * 60 * 1000
        );

        // Find user and save reset token

        const user = await User.findOneAndUpdate(
            {
                email: normalizedEmail
            },
            {
                $set: {
                    resetPasswordToken: hashedToken,
                    resetPasswordExpires: resetExpires
                }
            },
            {
                returnDocument: 'after'
            }
        );

        // Prevent revealing whether an email exists

        if (!user) {
            return res.status(200).json({
                message: successMessage
            });
        }

        try {

            // Generate frontend password reset URL

            const resetUrl = new URL(
                '/reset-password',
                process.env.FRONTEND_URL
            );

            resetUrl.searchParams.set(
                'token',
                resetToken
            );

            if (!['http:', 'https:'].includes(resetUrl.protocol)) {
                throw new Error('Invalid frontend URL protocol');
            }

            // Send password reset email through Brevo

            await sendBrevoEmail({

                to: user.email,

                subject: 'Reset Your Password',

                resetUrl: resetUrl.toString(),

                text: `
Hello,

We received a request to reset your Airbnb Clone password.

Open the following link to reset your password:

${resetUrl.toString()}

This link will expire in 15 minutes and can only be used once.

If you did not request a password reset, please ignore this email.

Airbnb Clone Team
                `
            });

        } catch (emailError) {

            // Clear token only if it still matches
            // the current reset request

            await User.updateOne(
                {
                    _id: user._id,
                    resetPasswordToken: hashedToken
                },
                {
                    $set: {
                        resetPasswordToken: null,
                        resetPasswordExpires: null
                    }
                }
            );

            // Never log reset tokens or credentials

            console.error(
                'Password reset email delivery failed'
            );
        }

        return res.status(200).json({
            message: successMessage
        });

    } catch (error) {

        console.error(
            'Forgot password request failed'
        );

        return res.status(500).json({
            message: 'Unable to process password reset request'
        });
    }
};

// ==========================================
// RESET PASSWORD
// ==========================================

const resetPassword = async (req, res) => {

    try {

        const {
            token,
            newPassword,
            confirmPassword
        } = req.body || {};

        // Validate required fields

        if (
            typeof token !== 'string' ||
            typeof newPassword !== 'string' ||
            typeof confirmPassword !== 'string' ||
            !token ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                message: 'Please fill all required fields'
            });
        }

        // Validate reset token format

        if (!/^[a-f0-9]{64}$/.test(token)) {
            return res.status(400).json({
                message: 'Invalid or expired password reset link'
            });
        }

        // Validate new password

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters'
            });
        }

        if (Buffer.byteLength(newPassword, 'utf8') > 72) {
            return res.status(400).json({
                message: 'Password must not exceed 72 bytes'
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: 'Passwords do not match'
            });
        }

        // Hash incoming token

        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        // Find user with valid and unexpired token

        const user = await User.findOne({

            resetPasswordToken: hashedToken,

            resetPasswordExpires: {
                $gt: new Date()
            }

        }).select('+password +tokenVersion');

        if (!user) {
            return res.status(400).json({
                message: 'Invalid or expired password reset link'
            });
        }

        // Prevent reusing current password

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

        // Support existing users without tokenVersion

        const currentVersion = user.tokenVersion ?? 0;

        const versionFilter = currentVersion === 0
            ? {
                $or: [
                    { tokenVersion: 0 },
                    { tokenVersion: { $exists: false } }
                ]
            }
            : {
                tokenVersion: currentVersion
            };

        // Update password, consume reset token
        // and invalidate existing JWT sessions atomically

        const updatedUser = await User.findOneAndUpdate(
            {
                _id: user._id,

                password: user.password,

                resetPasswordToken: hashedToken,

                resetPasswordExpires: {
                    $gt: new Date()
                },

                ...versionFilter
            },
            {
                $set: {
                    password: hashedPassword,
                    resetPasswordToken: null,
                    resetPasswordExpires: null
                },

                $inc: {
                    tokenVersion: 1
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!updatedUser) {
            return res.status(400).json({
                message: 'Invalid or expired password reset link'
            });
        }

        return res.status(200).json({
            message: 'Password reset successful. Please login with your new password.',
            requiresLogin: true
        });

    } catch (error) {

        console.error(
            'Password reset failed'
        );

        return res.status(500).json({
            message: 'Failed to reset password'
        });
    }
};

// ==========================================
// EXPORT CONTROLLER FUNCTIONS
// ==========================================

module.exports = {
    registerUser,
    loginUser,
    getProfile,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword
};