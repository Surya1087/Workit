const { Gig, Bid, Milestone } = require('../models');

module.exports = async function overview(req, res) {
  const user = req.user._id;
  try {
    const [projects, pending, recentBids] = await Promise.all([
      Gig.find({ $or: [{ ownerId: user }, { hiredFreelancerId: user }], status: { $in: ['open', 'assigned'] } })
        .select('title ownerId status updatedAt').sort({ updatedAt: -1 }).lean(),
      Bid.countDocuments({ freelancerId: user, status: 'pending' }),
      Bid.find({ freelancerId: user }).select('gigId status updatedAt').sort({ updatedAt: -1 })
        .limit(6).populate('gigId', 'title').lean(),
    ]);
    const open = projects.filter(p => p.status === 'open' && String(p.ownerId) === String(user));
    const [received, milestones] = await Promise.all([
      Bid.aggregate([
        { $match: { gigId: { $in: open.map(p => p._id) }, status: 'pending' } },
        { $group: { _id: '$gigId', total: { $sum: 1 }, latest: { $max: '$updatedAt' } } },
      ]),
      Milestone.find({ gigId: { $in: projects.filter(p => p.status === 'assigned').map(p => p._id) },
        $or: [{ clientId: user }, { freelancerId: user }] })
        .select('gigId title dueDate status updatedAt').sort({ dueDate: 1 }).lean(),
    ]);
    const counts = new Map(received.map(row => [String(row._id), row]));
    const byProject = new Map();
    for (const item of milestones) {
      const id = String(item.gigId);
      if (!byProject.has(id)) byProject.set(id, []);
      byProject.get(id).push(item);
    }
    return res.json({ success: true, data: {
      pending,
      projects: projects.map(p => ({
        id: p._id, title: p.title, role: String(p.ownerId) === String(user) ? 'Client' : 'Freelancer',
        status: p.status, updatedAt: p.updatedAt, proposals: counts.get(String(p._id))?.total || 0,
        lastProposal: counts.get(String(p._id))?.latest, milestones: byProject.get(String(p._id)) || [],
      })),
      bids: recentBids.filter(b => b.gigId).map(b => ({
        id: b.gigId._id, title: b.gigId.title, status: b.status, updatedAt: b.updatedAt,
      })),
    } });
  } catch {
    return res.status(500).json({ success: false, error: 'Could not load your dashboard.' });
  }
};
