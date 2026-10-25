const mongoose = require('mongoose');

const savedGigSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

savedGigSchema.index({ userId: 1, gigId: 1 }, { unique: true });
savedGigSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('SavedGig', savedGigSchema);
