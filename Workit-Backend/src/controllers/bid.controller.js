const { Bid, Gig, BID_STATUS, GIG_STATUS } = require('../models');
const { emitToUser } = require('../utils');

// Only copy fields the freelancer agreed to share at submission time.
function profilePreview(user) {
  return {
    bio: user.bio,
    skills: user.skills,
    portfolio: (user.portfolio || []).map(({ title, description, url }) => ({ title, description, url })),
  };
}

const createBid = async (req, res) => {
  try {
    const { gigId, message, price, contactName, contactEmail, contactPhone } = req.body;
    const freelancerId = req.user._id;

    const errors = [];

    if (!gigId || typeof gigId !== 'string' || !gigId.trim()) {
      errors.push('Gig ID is required');
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      errors.push('Message is required');
    }

    if (price === undefined || price === null) {
      errors.push('Price is required');
    } else if (typeof price !== 'number' || price < 1) {
      errors.push('Price must be a positive number');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors,
      });
    }

    const gig = await Gig.findById(gigId);

    if (!gig) {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    if (gig.status !== GIG_STATUS.OPEN) {
      return res.status(400).json({
        success: false,
        error: 'Gig is no longer accepting bids',
      });
    }

    if (gig.ownerId.toString() === freelancerId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You cannot bid on your own gig',
      });
    }

    // Use freelancerId from authenticated session, not client input
    const bid = await Bid.create({
      gigId,
      freelancerId,
      message: message.trim(),
      price,
      contactName: contactName?.trim() || '',
      contactEmail: contactEmail?.trim() || '',
      contactPhone: contactPhone?.trim() || '',
      profilePreview: req.body.shareProfile === true ? profilePreview(req.user) : undefined,
      status: BID_STATUS.PENDING,
    });

    await bid.populate('freelancerId', 'name');

    // Emit socket event to gig owner
    const gigOwnerId = gig.ownerId.toString();
    emitToUser(gigOwnerId, 'bid:received', {
      bidId: bid._id,
      gigId: gig._id,
      gigTitle: gig.title,
      freelancerName: bid.freelancerId.name,
      bidPrice: bid.price,
      message: bid.message,
    });

    return res.status(201).json({
      success: true,
      data: {
        id: bid._id,
        gigId: bid.gigId,
        freelancer: {
          id: bid.freelancerId._id,
          name: bid.freelancerId.name,
        },
        message: bid.message,
        price: bid.price,
        contactName: bid.contactName,
        contactEmail: bid.contactEmail,
        contactPhone: bid.contactPhone,
        shareProfile: Boolean(bid.profilePreview),
        status: bid.status,
        createdAt: bid.createdAt,
        updatedAt: bid.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error creating bid:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        error: 'You have already submitted a bid for this gig',
      });
    }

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
      error: 'Failed to create bid',
    });
  }
};

const getBidsForGig = async (req, res) => {
  try {
    const { gigId } = req.params;
    const userId = req.user._id;

    const gig = await Gig.findById(gigId);

    if (!gig) {
      return res.status(404).json({
        success: false,
        error: 'Gig not found',
      });
    }

    if (gig.ownerId.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the gig owner can view bids',
      });
    }

    const bids = await Bid.find({ gigId })
      .populate('freelancerId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const transformedBids = bids.map((bid) => ({
      id: bid._id,
      gigId: bid.gigId,
      freelancer: {
        id: bid.freelancerId._id,
        name: bid.freelancerId.name,
      },
      message: bid.message,
      price: bid.price,
      contactName: bid.contactName,
      contactEmail: bid.contactEmail,
      contactPhone: bid.contactPhone,
      profilePreview: bid.profilePreview,
      status: bid.status,
      createdAt: bid.createdAt,
      updatedAt: bid.updatedAt,
    }));

    return res.status(200).json({
      success: true,
      data: transformedBids,
      count: transformedBids.length,
    });
  } catch (error) {
    console.error('Error fetching bids for gig:', error);

    if (error.name === 'CastError' && error.kind === 'ObjectId') {
      return res.status(400).json({
        success: false,
        error: 'Invalid gig ID format',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch bids',
    });
  }
};

const getMyBid = async (req, res) => {
  try {
    const { gigId } = req.params;
    const freelancerId = req.user._id;

    const bid = await Bid.findOne({ gigId, freelancerId })
      .populate('freelancerId', 'name')
      .lean();

    if (!bid) {
      return res.status(404).json({
        success: false,
        error: 'Bid not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: bid._id,
        gigId: bid.gigId,
        freelancer: {
          id: bid.freelancerId._id,
          name: bid.freelancerId.name,
        },
        message: bid.message,
        price: bid.price,
        contactName: bid.contactName,
        contactEmail: bid.contactEmail,
        contactPhone: bid.contactPhone,
        shareProfile: Boolean(bid.profilePreview),
        status: bid.status,
        createdAt: bid.createdAt,
        updatedAt: bid.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error fetching user bid for gig:', error);

    if (error.name === 'CastError' && error.kind === 'ObjectId') {
      return res.status(400).json({
        success: false,
        error: 'Invalid gig ID format',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch bid',
    });
  }
};

const updateBid = async (req, res) => {
  try {
    const { bidId } = req.params;
    const { message, price } = req.body;
    const freelancerId = req.user._id;

    const bid = await Bid.findById(bidId);

    if (!bid) {
      return res.status(404).json({
        success: false,
        error: 'Bid not found',
      });
    }

    if (bid.freelancerId.toString() !== freelancerId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the bid owner can update this bid',
      });
    }

    if (bid.status !== BID_STATUS.PENDING) {
      return res.status(400).json({
        success: false,
        error: 'Cannot update a bid that is not pending',
      });
    }

    if (message !== undefined) {
      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({
          success: false,
          error: 'Message must be a non-empty string',
        });
      }
      bid.message = message.trim();
    }

    if (price !== undefined) {
      if (typeof price !== 'number' || price < 1) {
        return res.status(400).json({
          success: false,
          error: 'Price must be a positive number',
        });
      }
      bid.price = price;
    }

    for (const field of ['contactName', 'contactEmail', 'contactPhone']) {
      if (req.body[field] === undefined) continue;
      if (typeof req.body[field] !== 'string') {
        return res.status(400).json({ success: false, error: 'Invalid contact information' });
      }
      bid[field] = req.body[field].trim();
    }

    if (req.body.shareProfile !== undefined) {
      bid.profilePreview = req.body.shareProfile === true ? profilePreview(req.user) : undefined;
    }
    await bid.save();
    await bid.populate('freelancerId', 'name');

    return res.status(200).json({
      success: true,
      data: {
        id: bid._id,
        gigId: bid.gigId,
        freelancer: {
          id: bid.freelancerId._id,
          name: bid.freelancerId.name,
        },
        message: bid.message,
        price: bid.price,
        contactName: bid.contactName,
        contactEmail: bid.contactEmail,
        contactPhone: bid.contactPhone,
        shareProfile: Boolean(bid.profilePreview),
        status: bid.status,
        createdAt: bid.createdAt,
        updatedAt: bid.updatedAt,
      },
    });
  } catch (error) {
    console.error('Error updating bid:', error);

    if (error.name === 'CastError' && error.kind === 'ObjectId') {
      return res.status(400).json({
        success: false,
        error: 'Invalid bid ID format',
      });
    }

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
      error: 'Failed to update bid',
    });
  }
};

// A freelancer can withdraw only their own pending bid. Deleting it ensures the
// gig owner no longer sees it in their list of received bids.
const withdrawBid = async (req, res) => {
  try {
    const { bidId } = req.params;
    const freelancerId = req.user._id;

    const bid = await Bid.findOneAndDelete({
      _id: bidId,
      freelancerId,
      status: BID_STATUS.PENDING,
    });

    if (!bid) {
      const existingBid = await Bid.findById(bidId).lean();

      if (!existingBid) {
        return res.status(404).json({
          success: false,
          error: 'Bid not found',
        });
      }

      if (existingBid.freelancerId.toString() !== freelancerId.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Only the bid owner can withdraw this bid',
        });
      }

      return res.status(409).json({
        success: false,
        error: 'Only pending bids can be withdrawn',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Bid withdrawn successfully',
    });
  } catch (error) {
    console.error('Error withdrawing bid:', error);

    if (error.name === 'CastError' && error.kind === 'ObjectId') {
      return res.status(400).json({
        success: false,
        error: 'Invalid bid ID format',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to withdraw bid',
    });
  }
};

// ✅ FIXED: Handle null gigId when gig is deleted
const getMyBids = async (req, res) => {
  try {
    const freelancerId = req.user._id;

    const bids = await Bid.find({ freelancerId })
      .populate('gigId', 'title budget')
      .sort({ createdAt: -1 })
      .lean();

    // ✅ Filter out bids where gig has been deleted (gigId is null)
    const validBids = bids.filter(bid => bid.gigId !== null);

    // ✅ If there are bids with deleted gigs, clean them up
    if (validBids.length !== bids.length) {
      console.log(`⚠️ Found ${bids.length - validBids.length} bids with deleted gigs, cleaning up...`);
      const deletedGigBidIds = bids
        .filter(bid => bid.gigId === null)
        .map(bid => bid._id);
      
      // Delete bids with deleted gigs
      await Bid.deleteMany({ _id: { $in: deletedGigBidIds } });
    }

    const transformedBids = validBids.map((bid) => ({
      id: bid._id,
      gigId: bid.gigId._id,
      gig: {
        id: bid.gigId._id,
        title: bid.gigId.title,
        budget: bid.gigId.budget,
      },
      message: bid.message,
      price: bid.price,
      contactName: bid.contactName,
      contactEmail: bid.contactEmail,
      contactPhone: bid.contactPhone,
      status: bid.status,
      createdAt: bid.createdAt,
      updatedAt: bid.updatedAt,
    }));

    console.log('✅ Fetched user bids successfully:', transformedBids.length);

    return res.status(200).json({
      success: true,
      data: transformedBids,
      count: transformedBids.length,
    });
  } catch (error) {
    console.error('❌ Error fetching user bids:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch bids',
    });
  }
};

module.exports = {
  createBid,
  getBidsForGig,
  getMyBid,
  updateBid,
  withdrawBid,
  getMyBids,
};
