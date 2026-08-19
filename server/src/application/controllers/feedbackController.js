import { body, param } from 'express-validator';
import { Feedback, Student, Notification, User } from '../../infrastructure/database/models/index.js';
import {
  ALL_FEEDBACK_CATEGORIES,
  CHILD_SPECIFIC_CATEGORIES,
  scopeFromCategory,
} from '../../domain/constants/feedbackCategories.js';
import { handleValidation } from '../../presentation/middleware/validate.js';

function mapListItem(item) {
  return {
    id: String(item._id),
    category: item.category,
    scope: item.scope,
    subject: item.subject,
    academicSubject: item.academicSubject || '',
    targetTeacher: item.targetTeacher
      ? {
          id: String(item.targetTeacher._id || item.targetTeacher),
          name: item.targetTeacher.name || 'Subject teacher',
          teachingModule: item.targetTeacher.teachingModule || item.academicSubject || '',
        }
      : null,
    description: item.description,
    satisfactionRating: item.satisfactionRating,
    status: item.status,
    isAnonymous: item.isAnonymous,
    aboutStudent: item.aboutStudent
      ? {
          id: String(item.aboutStudent._id),
          fullName: item.aboutStudent.fullName,
          grade: item.aboutStudent.grade,
          section: item.aboutStudent.section,
          rollNumber: item.aboutStudent.rollNumber,
        }
      : null,
    submittedAt: item.submittedAt,
    firstViewedAt: item.firstViewedAt,
    respondedAt: item.respondedAt,
    resolvedAt: item.resolvedAt,
    replyCount: (item.replies || []).filter((r) => !r.isInternalNote).length,
  };
}

function mapParentDetail(item) {
  const publicReplies = (item.replies || [])
    .filter((r) => !r.isInternalNote)
    .map((r) => ({
      id: String(r._id),
      body: r.body,
      createdAt: r.createdAt,
      author: r.authorId
        ? {
            id: String(r.authorId._id || r.authorId),
            name: r.authorId.name || 'School staff',
            role: r.authorId.role || 'staff',
          }
        : { id: null, name: 'School staff', role: 'staff' },
    }));

  return {
    ...mapListItem(item),
    replies: publicReplies,
  };
}

export async function listMine(req, res, next) {
  try {
    const items = await Feedback.find({ submittedBy: req.user._id })
      .populate('aboutStudent', 'fullName grade section rollNumber')
      .populate('targetTeacher', 'name teachingModule')
      .sort({ submittedAt: -1 })
      .lean();

    res.json({ feedback: items.map(mapListItem) });
  } catch (err) {
    next(err);
  }
}

export async function getMineById(req, res, next) {
  try {
    const item = await Feedback.findById(req.params.id)
      .populate('aboutStudent', 'fullName grade section rollNumber')
      .populate('targetTeacher', 'name teachingModule')
      .populate('replies.authorId', 'name role')
      .lean();

    if (!item || String(item.submittedBy) !== String(req.user._id)) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    res.json({ feedback: mapParentDetail(item) });
  } catch (err) {
    next(err);
  }
}

export async function createFeedback(req, res, next) {
  try {
    const {
      category,
      satisfactionRating,
      subject,
      description,
      aboutStudent,
      isAnonymous,
      targetTeacherId,
    } = req.body;

    const scope = scopeFromCategory(category);
    if (!scope) {
      return res.status(422).json({
        message: 'Please correct the highlighted fields',
        errors: { category: 'Select a valid category' },
      });
    }

    let studentId = null;
    let targetTeacher = null;

    if (scope === 'child_specific') {
      if (!aboutStudent) {
        return res.status(422).json({
          message: 'Please correct the highlighted fields',
          errors: { aboutStudent: 'Select which child this feedback is about' },
        });
      }

      const student = await Student.findOne({
        _id: aboutStudent,
        linkedParents: req.user._id,
      });

      if (!student) {
        return res.status(403).json({
          message: 'You can only submit child-specific feedback for your linked students',
        });
      }

      studentId = student._id;

      if (targetTeacherId) {
        targetTeacher = await User.findOne({
          _id: targetTeacherId,
          role: 'teacher',
          status: 'active',
          teachingModule: { $ne: '' },
        })
          .select('_id name teachingModule')
          .lean();

        if (!targetTeacher) {
          return res.status(422).json({
            message: 'Please correct the highlighted fields',
            errors: { targetTeacherId: 'Select a valid subject teacher' },
          });
        }
      }
    }

    const doc = await Feedback.create({
      submittedBy: req.user._id,
      aboutStudent: studentId,
      scope,
      category,
      satisfactionRating,
      subject: (subject || '').trim(),
      academicSubject: targetTeacher?.teachingModule || '',
      targetTeacher: targetTeacher?._id || null,
      assignedTo: targetTeacher?._id || null,
      description: description.trim(),
      isAnonymous: Boolean(isAnonymous),
      status: 'new',
      submittedAt: new Date(),
    });

    // Notify active admins and the selected subject teacher. If no subject
    // teacher was selected, notify the student's class teacher instead.
    const recipients = [];
    const admins = await User.find({ role: 'admin', status: 'active' }).select('_id').lean();
    for (const admin of admins) recipients.push(admin._id);

    if (targetTeacher) {
      const already = recipients.some((id) => String(id) === String(targetTeacher._id));
      if (!already) recipients.push(targetTeacher._id);
    } else if (studentId) {
      const student = await Student.findById(studentId).select('classTeacher fullName').lean();
      if (student?.classTeacher) {
        const already = recipients.some((id) => String(id) === String(student.classTeacher));
        if (!already) recipients.push(student.classTeacher);
      }
    }

    if (recipients.length) {
      await Notification.insertMany(
        recipients.map((recipientId) => ({
          recipient: recipientId,
          type: 'feedback_submitted',
          title: 'New feedback submitted',
          body: targetTeacher
            ? `A parent submitted ${targetTeacher.teachingModule} feedback about their child.`
            : `A parent submitted feedback in category ${category}.`,
          relatedFeedback: doc._id,
          isRead: false,
          priority: 'normal',
        }))
      );
    }

    const populated = await Feedback.findById(doc._id)
      .populate('aboutStudent', 'fullName grade section rollNumber')
      .populate('targetTeacher', 'name teachingModule')
      .lean();

    res.status(201).json({
      message: 'Feedback submitted successfully',
      feedback: mapListItem(populated),
    });
  } catch (err) {
    next(err);
  }
}

export const createFeedbackValidators = [
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Select a category')
    .isIn(ALL_FEEDBACK_CATEGORIES)
    .withMessage('Select a valid category'),
  body('satisfactionRating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Choose a satisfaction rating from 1 to 5'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Please describe your experience')
    .isLength({ max: 1000 })
    .withMessage('Description must be at most 1000 characters'),
  body('subject').optional({ values: 'falsy' }).trim().isLength({ max: 200 }),
  body('aboutStudent')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Select a valid student'),
  body('targetTeacherId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Select a valid subject teacher'),
  body('isAnonymous').optional().isBoolean().withMessage('Anonymous must be true or false'),
  handleValidation,
];

export const idParamValidators = [
  param('id').isMongoId().withMessage('Invalid feedback id'),
  handleValidation,
];

export { CHILD_SPECIFIC_CATEGORIES };
