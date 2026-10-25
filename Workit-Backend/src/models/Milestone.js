const mongoose = require('mongoose');

const MILESTONE_STATUSES = [
  'planned',
  'in_progress',
  'submitted',
  'changes_requested',
  'approved',
];

const milestoneSchema = new mongoose.Schema(
  {
    gigId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', required: true, index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    freelancerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    amount: { type: Number, required: true, min: 0, max: 1000000 },
    dueDate: { type: Date, default: null },
    status: { type: String, enum: MILESTONE_STATUSES, default: 'planned', index: true },
  },
  { timestamps: true }
);

milestoneSchema.index({ gigId: 1, createdAt: 1 });

module.exports = { Milestone: mongoose.model('Milestone', milestoneSchema), MILESTONE_STATUSES };
