import mongoose from 'mongoose';
import { USER_ROLES, USER_STATUSES } from '../../../domain/constants/feedbackCategories.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
    },
    relationshipToStudent: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    teachingModule: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    preferredLanguage: {
      type: String,
      trim: true,
      default: 'en',
      maxlength: 40,
    },
    status: {
      type: String,
      enum: USER_STATUSES,
      default: 'pending',
    },
    lastActive: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

userSchema.index({ role: 1, status: 1 });

const User = mongoose.model('User', userSchema);

export default User;
