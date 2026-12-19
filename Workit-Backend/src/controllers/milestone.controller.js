const mongoose = require('mongoose');
const { Gig, GIG_STATUS } = require('../models');
const { Milestone, MILESTONE_STATUSES } = require('../models/Milestone');

const getMilestones = async (req, res) => {
  try {
    const { gigId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(gigId)) return res.status(400).json({ success: false, error: 'Invalid gig ID format' });

    const gig = await Gig.findById(gigId).select('ownerId hiredFreelancerId status');
    if (!gig) return res.status(404).json({ success: false, error: 'Gig not found' });

    const userId = req.user._id.toString();
    const allowed = gig.ownerId.toString() === userId || gig.hiredFreelancerId?.toString() === userId;
    if (!allowed) return res.status(403).json({ success: false, error: 'Only project participants can view milestones' });

    const milestones = await Milestone.find({ gigId }).sort({ createdAt: 1 }).lean();
    return res.status(200).json({ success: true, data: milestones });
  } catch (error) {
    console.error('Error fetching milestones:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch milestones' });
  }
};

const createMilestone = async (req, res) => {
  try {
    const { gigId } = req.params;
    const { title, description = '', amount, dueDate = null } = req.body;
    if (!mongoose.Types.ObjectId.isValid(gigId)) return res.status(400).json({ success: false, error: 'Invalid gig ID format' });
    if (!title || typeof title !== 'string' || title.trim().length < 3) return res.status(400).json({ success: false, error: 'Milestone title must be at least 3 characters' });
    if (typeof amount !== 'number' || amount < 0) return res.status(400).json({ success: false, error: 'Milestone amount must be a non-negative number' });

    const gig = await Gig.findById(gigId).select('ownerId hiredFreelancerId status');
    if (!gig) return res.status(404).json({ success: false, error: 'Gig not found' });
    if (gig.ownerId.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, error: 'Only the gig owner can create milestones' });
    if (gig.status !== GIG_STATUS.ASSIGNED || !gig.hiredFreelancerId) return res.status(409).json({ success: false, error: 'A freelancer must be hired before creating milestones' });

    const milestone = await Milestone.create({
      gigId,
      clientId: gig.ownerId,
      freelancerId: gig.hiredFreelancerId,
      title: title.trim(),
      description: String(description).trim(),
      amount,
      dueDate: dueDate ? new Date(dueDate) : null,
    });
    return res.status(201).json({ success: true, data: milestone });
  } catch (error) {
    console.error('Error creating milestone:', error);
    return res.status(400).json({ success: false, error: error.message || 'Failed to create milestone' });
  }
};

const updateMilestone = async (req, res) => {
  try {
    const { milestoneId } = req.params;
    const { status, title, description, amount, dueDate } = req.body;
    if (!mongoose.Types.ObjectId.isValid(milestoneId)) return res.status(400).json({ success: false, error: 'Invalid milestone ID format' });
    if (status && !MILESTONE_STATUSES.includes(status)) return res.status(400).json({ success: false, error: 'Invalid milestone status' });

    const milestone = await Milestone.findById(milestoneId);
    if (!milestone) return res.status(404).json({ success: false, error: 'Milestone not found' });

    const userId = req.user._id.toString();
    const isClient = milestone.clientId.toString() === userId;
    const isFreelancer = milestone.freelancerId.toString() === userId;
    if (!isClient && !isFreelancer) return res.status(403).json({ success: false, error: 'You cannot update this milestone' });

    if (isFreelancer && status && !['in_progress', 'submitted'].includes(status)) {
      return res.status(403).json({ success: false, error: 'Freelancers can only start or submit milestones' });
    }
    if (isClient && status && !['planned', 'in_progress', 'changes_requested', 'approved'].includes(status)) {
      return res.status(403).json({ success: false, error: 'Clients cannot set this milestone status' });
    }

    if (title !== undefined) milestone.title = String(title).trim();
    if (description !== undefined) milestone.description = String(description).trim();
    if (amount !== undefined) milestone.amount = amount;
    if (dueDate !== undefined) milestone.dueDate = dueDate ? new Date(dueDate) : null;
    if (status) milestone.status = status;
    await milestone.save();

    return res.status(200).json({ success: true, data: milestone });
  } catch (error) {
    console.error('Error updating milestone:', error);
    return res.status(400).json({ success: false, error: error.message || 'Failed to update milestone' });
  }
};

module.exports = { getMilestones, createMilestone, updateMilestone };
