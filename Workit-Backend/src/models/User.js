const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [1, 'Name cannot be empty'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    clerkUserId: {
      type: String,
      required: [true, 'Clerk user ID is required'],
      unique: true,
      index: true,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
      default: '',
    },
    skills: {
      type: [String],
      default: [],
      validate: {
        validator: (skills) => skills.length <= 30 && skills.every((skill) => skill.length <= 50),
        message: 'A profile can contain up to 30 skills of 50 characters each',
      },
    },
    portfolio: {
      type: [
        {
          title: { type: String, trim: true, maxlength: 120 },
          description: { type: String, trim: true, maxlength: 500 },
          url: { type: String, trim: true, maxlength: 500 },
        },
      ],
      default: [],
      validate: {
        validator: (items) => items.length <= 20,
        message: 'A profile can contain up to 20 portfolio items',
      },
    },
    avatarUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    availability: {
      type: String,
      enum: ['available', 'busy', 'unavailable'],
      default: 'available',
    },
    timezone: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'UTC',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const User = mongoose.model('User', userSchema);

module.exports = User;
