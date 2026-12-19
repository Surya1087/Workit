const { Gig, GIG_STATUS, Bid } = require('../models');

const gigQuery = require('../utils/gigQuery');

const fetchGigs = async (req, res, own) => {
  let options;
  try {
    options = gigQuery(req.query, own ? 'all' : 'open');
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
  const { query, sort, limit, skip } = options;
  if (req.user) query.ownerId = own ? req.user._id : { $ne: req.user._id };

  try {
    const gigs = await Gig.find(query)
      .populate('ownerId', 'name')
      .sort(sort)
      .limit(limit)
      .skip(skip)
      .lean();

    // Owner statistics cover every matching gig, including later pages.
    const [summary] = own ? await Gig.aggregate([
      { $match: query },
      { $group: {
        _id: null,
        total: { $sum: 1 },
        open: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
        assigned: { $sum: { $cond: [{ $eq: ['$status', 'assigned'] }, 1, 0] } },
        budget: { $sum: '$budget' },
      } },
      { $project: { _id: 0 } },
    ]) : [];
    const total = own ? summary?.total ?? 0 : await Gig.countDocuments(query);

    const formattedGigs = gigs.map((gig) => ({
      id: gig._id,
      title: gig.title,
      description: gig.description,
      budget: gig.budget,
      category: gig.category,
      status: gig.status,
      ownerId: gig.ownerId?._id || null,
      owner: gig.ownerId ? { id: gig.ownerId._id, name: gig.ownerId.name } : null,
      createdAt: gig.createdAt,
      updatedAt: gig.updatedAt,
    }));

    console.log('✅ [listGigs] Returning', formattedGigs.length, 'gigs');

    return res.status(200).json({
      success: true,
      data: formattedGigs,
      total,
      summary,
      count: formattedGigs.length,
      limit,
      skip,
    });
  } catch (error) {
    console.error('❌ [listGigs] Error:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch gigs',
    });
  }
};

const getGigById = async (req, res) => {
  try {
    const { id } = req.params;

    const gig = await Gig.findById(id)
      .populate('ownerId', 'name createdAt')
      .lean();

    if (!gig) {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    const [proposalCount, clientGigCount] = await Promise.all([
      Bid.countDocuments({ gigId: id }),
      gig.ownerId ? Gig.countDocuments({ ownerId: gig.ownerId._id }) : null,
    ]);

    // Check if the requesting user is the owner
    const isOwner = req.user && gig.ownerId && gig.ownerId._id.toString() === req.user._id.toString();

    const data = {
      id: gig._id,
      title: gig.title,
      description: gig.description,
      budget: gig.budget,
      category: gig.category,
      skills: gig.skills,
      timeline: gig.timeline,
      experience: gig.experience,
      deliverables: gig.deliverables,
      status: gig.status,
      ownerId: gig.ownerId?._id || null,
      owner: gig.ownerId ? { id: gig.ownerId._id, name: gig.ownerId.name } : null,
      isOwner,
      proposalCount,
      clientGigCount,
      clientSince: gig.ownerId?.createdAt,
      createdAt: gig.createdAt,
      updatedAt: gig.updatedAt,
    };

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Error fetching gig:', error);

    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch gig',
    });
  }
};

const listGigs = (req, res) => fetchGigs(req, res, false);
const getMyGigs = (req, res) => fetchGigs(req, res, true);

const createGig = async (req, res) => {
  try {
    const { title, description, budget } = req.body;
    
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. User not found in request.',
      });
    }

    const ownerId = req.user._id;

    // Validation
    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Title is required',
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Description is required',
      });
    }

    if (!budget || budget < 1) {
      return res.status(400).json({
        success: false,
        error: 'Budget must be at least 1',
      });
    }

    const brief = {};
    for (const key of ['category', 'timeline', 'experience', 'deliverables']) {
      const value = req.body[key];
      if (value === undefined) continue;
      if (typeof value !== 'string') return res.status(400).json({ success: false, error: 'Invalid ' + key });
      if (value.trim()) brief[key] = value.trim();
    }
    if (req.body.skills !== undefined) {
      if (!Array.isArray(req.body.skills) || req.body.skills.some(skill => typeof skill !== 'string')) {
        return res.status(400).json({ success: false, error: 'Invalid skills' });
      }
      brief.skills = [...new Set(req.body.skills.map(skill => skill.trim()).filter(Boolean))];
    }
    // Create gig
    const gig = await Gig.create({
      title: title.trim(),
      description: description.trim(),
      budget: Number(budget),
      ...brief,
      ownerId,
    });

    await gig.populate('ownerId', 'name');

    const data = {
      id: gig._id,
      title: gig.title,
      description: gig.description,
      budget: gig.budget,
      category: gig.category,
      skills: gig.skills,
      timeline: gig.timeline,
      experience: gig.experience,
      deliverables: gig.deliverables,
      status: gig.status,
      ownerId: gig.ownerId?._id || null,
      owner: gig.ownerId ? { id: gig.ownerId._id, name: gig.ownerId.name } : null,
      isOwner: true,
      createdAt: gig.createdAt,
      updatedAt: gig.updatedAt,
    };

    console.log('✅ Gig created successfully');
    return res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('❌ Error creating gig:', error);

    if (error.name === 'ValidationError') {
      const details = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details,
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to create gig',
    });
  }
};

// ✅ NEW: Delete gig function
const deleteGig = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const gig = await Gig.findById(id);

    if (!gig) {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    // Check if user is the owner
    if (gig.ownerId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to delete this gig',
      });
    }

    // Delete the gig
    await Gig.findByIdAndDelete(id);

    console.log('✅ Gig deleted successfully:', id);

    return res.status(200).json({
      success: true,
      message: 'Gig deleted successfully',
      data: { id },
    });
  } catch (error) {
    console.error('❌ Error deleting gig:', error);

    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to delete gig',
    });
  }
};

const closeGig = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const gig = await Gig.findById(id);

    if (!gig) {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    // Check if user is the owner
    if (gig.ownerId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to close this gig',
      });
    }

    gig.status = GIG_STATUS.CLOSED;
    await gig.save();
    await gig.populate('ownerId', 'name');

    const data = {
      id: gig._id,
      title: gig.title,
      description: gig.description,
      budget: gig.budget,
      category: gig.category,
      skills: gig.skills,
      timeline: gig.timeline,
      experience: gig.experience,
      deliverables: gig.deliverables,
      status: gig.status,
      ownerId: gig.ownerId?._id || null,
      owner: gig.ownerId ? { id: gig.ownerId._id, name: gig.ownerId.name } : null,
      isOwner: true,
      createdAt: gig.createdAt,
      updatedAt: gig.updatedAt,
    };

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Error closing gig:', error);

    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to close gig',
    });
  }
};

module.exports = {
  listGigs,
  getGigById,
  getMyGigs,
  createGig,
  deleteGig,
  closeGig,
};