const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const crypto = require('crypto');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const nodemailer = require('nodemailer');

// Email transporter (configure with your email service)
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// @desc    Send email verification
// @route   POST /api/security/send-verification
// @access  Private
const sendEmailVerification = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (user.emailVerified) {
            return res.status(400).json({ message: 'Email already verified' });
        }

        // Generate verification token
        const verificationToken = crypto.randomBytes(32).toString('hex');
        user.emailVerificationToken = verificationToken;
        user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
        await user.save();

        // Send email
        const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
        await transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: user.email,
            subject: 'Verify Your Email',
            html: `
                <h1>Email Verification</h1>
                <p>Please click the link below to verify your email address:</p>
                <a href="${verificationUrl}">Verify Email</a>
                <p>This link expires in 24 hours.</p>
            `,
        });

        res.json({ message: 'Verification email sent' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Verify email
// @route   POST /api/security/verify-email/:token
// @access  Public
const verifyEmail = async (req, res) => {
    try {
        const user = await User.findOne({
            emailVerificationToken: req.params.token,
            emailVerificationExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }

        user.emailVerified = true;
        user.emailVerificationToken = undefined;
        user.emailVerificationExpires = undefined;
        await user.save();

        await ActivityLog.create({
            user: user._id,
            action: 'Email verified',
            actionType: 'other',
            status: 'success',
        });

        res.json({ message: 'Email verified successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Request password reset
// @route   POST /api/security/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            // Don't reveal if email exists
            return res.json({ message: 'If email exists, reset link will be sent' });
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        user.passwordResetToken = resetToken;
        user.passwordResetExpires = Date.now() + 1 * 60 * 60 * 1000; // 1 hour
        await user.save();

        // Send email
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
        await transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: user.email,
            subject: 'Password Reset Request',
            html: `
                <h1>Password Reset</h1>
                <p>You requested a password reset. Click the link below to reset your password:</p>
                <a href="${resetUrl}">Reset Password</a>
                <p>This link expires in 1 hour.</p>
                <p>If you didn't request this, please ignore this email.</p>
            `,
        });

        await ActivityLog.create({
            user: user._id,
            action: 'Password reset requested',
            actionType: 'other',
            status: 'success',
        });

        res.json({ message: 'If email exists, reset link will be sent' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Reset password
// @route   POST /api/security/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
    try {
        const { password } = req.body;

        const user = await User.findOne({
            passwordResetToken: req.params.token,
            passwordResetExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }

        // Hash password (assuming you have a pre-save hook in User model)
        user.password = password;
        user.passwordResetToken = undefined;
        user.passwordResetExpires = undefined;
        user.loginAttempts = 0;
        user.lockUntil = undefined;
        await user.save();

        await ActivityLog.create({
            user: user._id,
            action: 'Password reset completed',
            actionType: 'other',
            status: 'success',
        });

        res.json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Enable 2FA - Generate secret
// @route   POST /api/security/2fa/enable
// @access  Private
const enable2FA = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (user.settings.twoFactorEnabled) {
            return res.status(400).json({ message: '2FA already enabled' });
        }

        // Generate secret
        const secret = speakeasy.generateSecret({
            name: `B2B Platform (${user.email})`,
        });

        // Store temporarily (will be confirmed in verify step)
        user.twoFactorSecret = secret.base32;
        await user.save();

        // Generate QR code
        const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);

        res.json({
            secret: secret.base32,
            qrCode: qrCodeUrl,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Verify and confirm 2FA
// @route   POST /api/security/2fa/verify
// @access  Private
const verify2FA = async (req, res) => {
    try {
        const { token } = req.body;
        const user = await User.findById(req.user.id);

        if (!user.twoFactorSecret) {
            return res.status(400).json({ message: '2FA not initiated' });
        }

        // Verify token
        const verified = speakeasy.totp.verify({
            secret: user.twoFactorSecret,
            encoding: 'base32',
            token,
        });

        if (!verified) {
            return res.status(400).json({ message: 'Invalid token' });
        }

        user.settings.twoFactorEnabled = true;
        await user.save();

        await ActivityLog.create({
            user: user._id,
            action: '2FA enabled',
            actionType: 'other',
            status: 'success',
        });

        res.json({ message: '2FA enabled successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Disable 2FA
// @route   POST /api/security/2fa/disable
// @access  Private
const disable2FA = async (req, res) => {
    try {
        const { password } = req.body;
        const user = await User.findById(req.user.id);

        // Verify password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid password' });
        }

        user.settings.twoFactorEnabled = false;
        user.twoFactorSecret = undefined;
        await user.save();

        await ActivityLog.create({
            user: user._id,
            action: '2FA disabled',
            actionType: 'other',
            status: 'success',
        });

        res.json({ message: '2FA disabled successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get user activity logs
// @route   GET /api/security/activity-logs
// @access  Private
const getActivityLogs = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const logs = await ActivityLog.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await ActivityLog.countDocuments({ user: req.user.id });

        res.json({
            logs,
            total,
            page: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Export user data (GDPR)
// @route   GET /api/security/export-data
// @access  Private
const exportUserData = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        const orders = await Order.find({ customer: req.user.id });
        const activityLogs = await ActivityLog.find({ user: req.user.id });

        const userData = {
            profile: user,
            orders,
            activityLogs,
            exportedAt: new Date(),
        };

        res.json(userData);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Delete user account (GDPR)
// @route   DELETE /api/security/delete-account
// @access  Private
const deleteAccount = async (req, res) => {
    try {
        const { password } = req.body;
        const user = await User.findById(req.user.id);

        // Verify password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid password' });
        }

        // Anonymize data instead of hard delete (GDPR compliant)
        user.name = 'Deleted User';
        user.email = `deleted_${user._id}@deleted.com`;
        user.password = crypto.randomBytes(32).toString('hex');
        user.phone = '';
        user.profileImage = '';
        user.status = 'blocked';
        await user.save();

        await ActivityLog.create({
            user: user._id,
            action: 'Account deleted',
            actionType: 'delete',
            status: 'success',
        });

        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    sendEmailVerification,
    verifyEmail,
    forgotPassword,
    resetPassword,
    enable2FA,
    verify2FA,
    disable2FA,
    getActivityLogs,
    exportUserData,
    deleteAccount,
};
