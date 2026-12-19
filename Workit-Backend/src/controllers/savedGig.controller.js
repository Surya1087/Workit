const mongoose = require('mongoose');
const SavedGig = require('../models/SavedGig');
const { Gig } = require('../models');

const listSavedGigs = async (req, res) => {
  try {
    const saved = await SavedGig.find({ userId: req.user._id })
      .populate({ path: 'gigId', populate: { path: 'ownerId', select: 'name' } })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: saved
        .filter((item) => item.gigId)
        .map((item) => ({
          id: item.gigId._id,
          title: item.gigId.title,
          description: item.gigId.description,
          budget: item.gigId.budget,
          status: item.gigId.status,
          owner: item.gigId.ownerId
            ? { id: item.gigId.ownerId._id, name: item.gigId.ownerId.name }
            : null,
          createdAt: item.gigId.createdAt,
          savedAt: item.createdAt,
        })),
    });
  } catch (error) {
    console.error('Error fetching saved gigs:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch saved gigs' });
  }
};

const saveGig = async (req, res) => {
  try {
    const { gigId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(gigId)) {
      return res.status(400).json({ success: false, error: 'Invalid gig ID format' });
    }

    const gig = await Gig.findById(gigId).select('_id status');
    if (!gig) return res.status(404).json({ success: false, error: 'Gig not found' });

    await SavedGig.create({ userId: req.user._id, gigId });
    return res.status(201).json({ success: true, data: { gigId } });
  } catch (error) {
    if (error.code === 11000) return res.status(200).json({ success: true, data: { gigId: req.params.gigId } });
    console.error('Error saving gig:', error);
    return res.status(500).json({ success: false, error: 'Failed to save gig' });
  }
};

const unsaveGig = async (req, res) => {
  try {
    const { gigId } = req.params;
    const result = await SavedGig.deleteOne({ userId: req.user._id, gigId });
    return res.status(200).json({ success: true, data: { gigId, removed: result.deletedCount > 0 } });
  } catch (error) {
    console.error('Error removing saved gig:', error);
    return res.status(500).json({ success: false, error: 'Failed to remove saved gig' });
  }
};

module.exports = { listSavedGigs, saveGig, unsaveGig };
