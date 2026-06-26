const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

// GET /api/users/search?q=name - Search users by name/email
router.get('/search', protect, async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.json({ users: [] });
    }

    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ],
      _id: { $ne: req.user._id }, // Exclude self
    })
      .select('name email avatarColor avatar')
      .limit(10);

    res.json({ users });
  } catch (error) {
    next(error);
  }
});

// GET /api/users/:id - Get a user's public profile
router.get('/:id', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/me - Update current user's profile
router.put(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 1, max: 50 }),
    body('bio').optional().isLength({ max: 200 }),
  ],
  async (req, res, next) => {
    try {
      const { name, bio, avatarColor } = req.body;
      const user = await User.findById(req.user._id);

      if (name !== undefined) user.name = name;
      if (bio !== undefined) user.bio = bio;
      if (avatarColor !== undefined) user.avatarColor = avatarColor;

      await user.save();
      res.json({ user: user.toSafeObject() });
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/users/me/password - Change password
router.put(
  '/me/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = await User.findById(req.user._id).select('+password');

      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }

      user.password = newPassword;
      await user.save();

      res.json({ message: 'Password updated successfully.' });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
