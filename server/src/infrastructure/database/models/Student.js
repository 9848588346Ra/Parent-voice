import mongoose from 'mongoose';

const gpaPointSchema = new mongoose.Schema(
  {
    term: { type: String, required: true, trim: true, maxlength: 40 },
    gpa: { type: Number, required: true, min: 0, max: 4 },
  },
  { _id: false }
);

const subjectResultSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true, maxlength: 80 },
    teacherName: { type: String, trim: true, default: '', maxlength: 120 },
    grade: { type: String, trim: true, default: '', maxlength: 10 },
    percentage: { type: Number, min: 0, max: 100, default: null },
  },
  { _id: false }
);

const missingWorkSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true, maxlength: 80 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    dueDate: { type: Date, default: null },
  },
  { _id: true }
);

const studentSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Student full name is required'],
      trim: true,
      maxlength: 120,
    },
    grade: {
      type: String,
      required: [true, 'Grade is required'],
      trim: true,
      maxlength: 20,
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      trim: true,
      maxlength: 10,
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      trim: true,
      maxlength: 20,
    },
    admissionNumber: {
      type: String,
      required: [true, 'Admission number is required'],
      trim: true,
      unique: true,
      maxlength: 40,
    },
    linkedParents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    classTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Read-only academic context for parent dashboard / progress screens.
    // Populated by seed or school import — no parent/teacher edit UI in scope.
    currentGpa: {
      type: Number,
      min: 0,
      max: 4,
      default: null,
    },
    attendancePercent: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    academicSession: {
      type: String,
      trim: true,
      default: '2082 B.S. (2025-26)',
      maxlength: 60,
    },
    previousGpa: {
      type: Number,
      min: 0,
      max: 4,
      default: null,
    },
    currentTerm: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    gpaTrend: {
      type: [gpaPointSchema],
      default: [],
    },
    subjectResults: {
      type: [subjectResultSchema],
      default: [],
    },
    missingWork: {
      type: [missingWorkSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

studentSchema.index({ grade: 1, section: 1 });
studentSchema.index({ classTeacher: 1 });
studentSchema.index({ linkedParents: 1 });

const Student = mongoose.model('Student', studentSchema);

export default Student;
