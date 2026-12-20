const express = require('express');
const crypto = require('crypto');
const User = require('../models/User');
const DevEmail = require('../models/DevEmail');
const { signToken, protect } = require('../middleware/auth');
const {
  sendEmail,
  buildVerificationEmail,
  buildPasswordResetEmail,
  isSmtpConfigured,
} = require('../services/emailService');

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    phone: user.phone || '',
    defaultAddress: user.defaultAddress || '',
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register (Customer registration ONLY — Admin accounts cannot be registered here)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone = '', defaultAddress = '' } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (String(password).length < 8 || !/\d/.test(String(password))) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters long and include at least one number.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = new User({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'user', // Hardcoded: admin accounts are strictly separate
      isVerified: false,
      phone: String(phone).trim(),
      defaultAddress: String(defaultAddress).trim(),
    });

    const rawToken = user.generateVerificationToken();
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${clientUrl}/verify-email/${rawToken}`;
    const emailPayload = buildVerificationEmail({ name: user.name, verifyUrl });

    const emailRes = await sendEmail({
      to: user.email,
      ...emailPayload,
      category: 'verification',
    });

    return res.status(201).json({
      message:
        'Registration successful! Please check your email and click the verification link before logging in.',
      emailDelivery: emailRes.delivery,
      ...(emailRes.delivery === 'dev_mailbox' ? { devPreviewUrl: verifyUrl } : {}),
    });
  } catch (err) {
    console.error('[Auth Register]', err);
    return res.status(500).json({ message: err.message || 'Registration failed.' });
  }
});

// GET /api/auth/verify-email/:token
router.get('/verify-email/:token', async (req, res) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      verificationToken: hashed,
      verificationTokenExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: 'Verification link is invalid or has expired. Please request a new verification email.',
      });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    return res.json({
      message: 'Email verified successfully! You can now log in and order pizza.',
      email: user.email,
    });
  } catch (err) {
    console.error('[Verify Email]', err);
    return res.status(500).json({ message: 'Email verification failed.' });
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Please provide your registered email address.' });
    }

    const user = await User.findOne({ email, role: 'user' });
    if (!user) {
      return res.json({
        message: 'If an unverified account exists for that email, a fresh verification link has been sent.',
      });
    }
    if (user.isVerified) {
      return res.status(400).json({ message: 'This email is already verified. You can log in directly.' });
    }

    const rawToken = user.generateVerificationToken();
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verifyUrl = `${clientUrl}/verify-email/${rawToken}`;
    const emailPayload = buildVerificationEmail({ name: user.name, verifyUrl });

    const emailRes = await sendEmail({
      to: user.email,
      ...emailPayload,
      category: 'verification',
    });

    return res.json({
      message: 'A new verification link has been sent to your email.',
      emailDelivery: emailRes.delivery,
      ...(emailRes.delivery === 'dev_mailbox' ? { devPreviewUrl: verifyUrl } : {}),
    });
  } catch (err) {
    console.error('[Resend Verification]', err);
    return res.status(500).json({ message: 'Could not resend verification email.' });
  }
});

// POST /api/auth/login (Customer Login)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        message: 'Admin accounts must sign in through the dedicated Admin Portal (/admin/login).',
      });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: 'Please verify your email address before logging in.',
        needsVerification: true,
        email: user.email,
      });
    }

    const token = signToken(user);
    return res.json({
      message: 'Logged in successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('[User Login]', err);
    return res.status(500).json({ message: 'Login failed.' });
  }
});

// POST /api/auth/admin/login (Dedicated Admin Login — completely separate from user flow)
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Admin email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail, role: 'admin' }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Admin authenticated successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('[Admin Login]', err);
    return res.status(500).json({ message: 'Admin login failed.' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Please enter your account email address.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({
        message: 'If an account with that email exists, a password reset link has been sent.',
      });
    }

    const rawToken = user.generateResetPasswordToken();
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password/${rawToken}`;
    const emailPayload = buildPasswordResetEmail({ name: user.name, resetUrl });

    const emailRes = await sendEmail({
      to: user.email,
      ...emailPayload,
      category: 'password_reset',
    });

    return res.json({
      message: 'Password reset link has been sent to your email (valid for 15 minutes).',
      emailDelivery: emailRes.delivery,
      ...(emailRes.delivery === 'dev_mailbox' ? { devPreviewUrl: resetUrl } : {}),
    });
  } catch (err) {
    console.error('[Forgot Password]', err);
    return res.status(500).json({ message: 'Failed to process password reset request.' });
  }
});

// POST /api/auth/reset-password/:token
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || String(password).length < 8 || !/\d/.test(String(password))) {
      return res.status(400).json({
        message: 'New password must be at least 8 characters and include at least one number.',
      });
    }

    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password');

    if (!user) {
      return res.status(400).json({ message: 'Password reset link is invalid or has expired.' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({
      message: 'Your password has been updated. You can now sign in with your new password.',
    });
  } catch (err) {
    console.error('[Reset Password]', err);
    return res.status(500).json({ message: 'Failed to reset password.' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

// GET /api/auth/dev-emails (Dev Mailbox inspector for zero-SMTP testing & demos)
router.get('/dev-emails', async (req, res) => {
  try {
    const emails = await DevEmail.find().sort({ createdAt: -1 }).limit(25);
    return res.json({
      smtpConfigured: isSmtpConfigured(),
      emails,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Could not load dev mailbox.' });
  }
});

router.delete('/dev-emails', async (req, res) => {
  try {
    await DevEmail.deleteMany({});
    return res.json({ message: 'Dev mailbox cleared.' });
  } catch (err) {
    return res.status(500).json({ message: 'Could not clear dev mailbox.' });
  }
});

module.exports = router;
