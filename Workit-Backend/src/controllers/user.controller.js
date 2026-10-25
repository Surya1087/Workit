const User = require('../models/User');
const mongoose = require('mongoose');

const profileFields = 'name bio skills portfolio avatarUrl availability timezone createdAt updatedAt';

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid user ID format',
      });
    }

    const user = await User.findById(id).select(profileFields);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        bio: user.bio,
        skills: user.skills,
        portfolio: user.portfolio,
        avatarUrl: user.avatarUrl,
        availability: user.availability,
        timezone: user.timezone,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user',
    });
  }
};

const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(profileFields);
    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error fetching own profile:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch profile' });
  }
};

const updateMyProfile = async (req, res) => {
  try {
    const { bio, skills, portfolio, avatarUrl, availability, timezone } = req.body;

    if (bio !== undefined && typeof bio !== 'string') {
      return res.status(400).json({ success: false, error: 'Bio must be a string' });
    }

    if (skills !== undefined && (!Array.isArray(skills) || skills.some((skill) => typeof skill !== 'string'))) {
      return res.status(400).json({ success: false, error: 'Skills must be an array of strings' });
    }

    if (portfolio !== undefined && (!Array.isArray(portfolio) || portfolio.some((item) => !item || typeof item !== 'object'))) {
      return res.status(400).json({ success: false, error: 'Portfolio must be an array of objects' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        ...(bio !== undefined ? { bio: bio.trim() } : {}),
        ...(skills !== undefined ? { skills: skills.map((skill) => skill.trim()).filter(Boolean) } : {}),
        ...(portfolio !== undefined ? { portfolio } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl: String(avatarUrl).trim() } : {}),
        ...(availability !== undefined ? { availability } : {}),
        ...(timezone !== undefined ? { timezone: String(timezone).trim() } : {}),
      },
      { new: true, runValidators: true, select: profileFields }
    );

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error updating own profile:', error);
    return res.status(400).json({ success: false, error: error.message || 'Failed to update profile' });
  }
};

module.exports = {
  getUserById,
  getMyProfile,
  updateMyProfile,
};
