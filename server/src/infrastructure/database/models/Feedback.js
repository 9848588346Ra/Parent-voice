import mongoose from 'mongoose';
import {
  ALL_FEEDBACK_CATEGORIES,
  FEEDBACK_SCOPES,
  FEEDBACK_STATUSES,
} from '../../../domain/constants/feedbackCategories.js';

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true },
    storedName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, trim: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    url: { type: String, required: true, trim: true },
  },
  { _id: true }
);

const replySchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: [true, 'Reply body is required'],
      trim: true,
      maxlength: 5000,
    },
    // Internal notes are visible to staff only — never returned to parents.
    isInternalNote: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const feedbackSchema = new mongoose.Schema(
  {
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Required when scope === 'child_specific'; must be null for institutional.
    aboutStudent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      default: null,
      index: true,
    },
    scope: {
      type: String,
      enum: FEEDBACK_SCOPES,
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: ALL_FEEDBACK_CATEGORIES,
      required: true,
      index: true,
    },
    satisfactionRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    subject: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    academicSubject: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
      index: true,
    },
    targetTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 1000,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: FEEDBACK_STATUSES,
      default: 'new',
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    // Embedded replies — always loaded with the parent document.
    replies: {
      type: [replySchema],
      default: [],
    },
    submittedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    // Set the first time a staff member opens the item.
    firstViewedAt: {
      type: Date,
      default: null,
    },
    // Set on the first non-internal reply from staff.
    respondedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

feedbackSchema.pre('validate', function enforceStudentScope(next) {
  if (this.scope === 'child_specific' && !this.aboutStudent) {
    this.invalidate(
      'aboutStudent',
      'aboutStudent is required for child-specific feedback'
    );
  }
  if (this.scope === 'institutional' && this.aboutStudent) {
    this.invalidate(
      'aboutStudent',
      'aboutStudent must be null for institutional feedback'
    );
  }
  next();
});

feedbackSchema.index({ status: 1, submittedAt: -1 });
feedbackSchema.index({ assignedTo: 1, status: 1 });

const Feedback = mongoose.model('Feedback', feedbackSchema);

export default Feedback;
