import { body, param } from 'express-validator';
import { Feedback, Student, Notification, User } from '../../infrastructure/database/models/index.js';
import { FEEDBACK_STATUSES } from '../../domain/constants/feedbackCategories.js';
import { handleValidation } from '../../presentation/middleware/validate.js';

function submitterForStaff(item) {
  if (item.isAnonymous) {
    return { id: null, name: 'Anonymous parent', email: null, anonymous: true };
  }
  if (!item.submittedBy) {
    return { id: null, name: 'Parent', email: null, anonymous: false };
  }
  return {
    id: String(item.submittedBy._id || item.submittedBy),
    name: item.submittedBy.name || 'Parent',
    email: item.submittedBy.email || null,
    anonymous: false,
  };
}

function mapStudent(student) {
  if (!student) return null;
  return {
    id: String(student._id),
    fullName: student.fullName,
    grade: student.grade,
    section: student.section,
    rollNumber: student.rollNumber,
  };
}

function mapReply(reply, includeInternal) {
  if (reply.isInternalNote && !includeInternal) return null;
  return {
    id: String(reply._id),
    body: reply.body,
    isInternalNote: Boolean(reply.isInternalNote),
    createdAt: reply.createdAt,
    author: reply.authorId
      ? {
          id: String(reply.authorId._id || reply.authorId),
          name: reply.authorId.name || 'School staff',
          role: reply.authorId.role || 'staff',
        }
      : { id: null, name: 'School staff', role: 'staff' },
  };
}

function mapStaffListItem(item) {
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
    aboutStudent: mapStudent(item.aboutStudent),
    submittedBy: submitterForStaff(item),
    assignedTo: item.assignedTo
      ? {
          id: String(item.assignedTo._id || item.assignedTo),
          name: item.assignedTo.name || null,
        }
      : null,
    submittedAt: item.submittedAt,
    firstViewedAt: item.firstViewedAt,
    respondedAt: item.respondedAt,
    resolvedAt: item.resolvedAt,
    replyCount: (item.replies || []).length,
    publicReplyCount: (item.replies || []).filter((r) => !r.isInternalNote).length,
    internalNoteCount: (item.replies || []).filter((r) => r.isInternalNote).length,
  };
}

function mapStaffDetail(item) {
  return {
    ...mapStaffListItem(item),
    replies: (item.replies || [])
      .map((r) => mapReply(r, true))
      .filter(Boolean),
  };
}

async function teacherStudentIds(teacherId) {
  const students = await Student.find({ classTeacher: teacherId }).select('_id').lean();
  return students.map((s) => s._id);
}

/**
 * Access rule for staff-facing feedback.
 * Admins see everything. Teachers see child-specific feedback that is either
 * targeted at them directly or concerns a student in their class.
 * This predicate is the single source of truth used by both the list query
 * and the per-item access check, so the two cannot diverge.
 */
async function buildStaffQuery(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'teacher') {
    const ids = await teacherStudentIds(user._id);
    return {
      scope: 'child_specific',
      $or: [{ targetTeacher: user._id }, { aboutStudent: { $in: ids } }],
    };
  }
  return null;
}

async function loadAccessibleFeedback(user, id) {
  const query = await buildStaffQuery(user);
  if (!query) return null;

  const item = await Feedback.findById(id)
    .populate('aboutStudent', 'fullName grade section rollNumber classTeacher')
    .populate('submittedBy', 'name email')
    .populate('assignedTo', 'name role')
    .populate('targetTeacher', 'name role teachingModule')
    .populate('replies.authorId', 'name role');

  if (!item) return null;

  if (user.role === 'teacher') {
    // Must mirror buildStaffQuery exactly: child-specific scope, and either
    // targeted at this teacher or concerning a student in their class.
    if (item.scope !== 'child_specific') return null;

    const isTargetTeacher =
      item.targetTeacher &&
      String(item.targetTeacher._id || item.targetTeacher) === String(user._id);

    const isClassTeacher =
      item.aboutStudent?.classTeacher &&
      String(item.aboutStudent.classTeacher) === String(user._id);

    if (!isTargetTeacher && !isClassTeacher) return null;
  }

  return item;
}

export async function listStaffFeedback(req, res, next) {
  try {
    const query = await buildStaffQuery(req.user);
    if (!query) return res.status(403).json({ message: 'Forbidden' });

    const status = req.query.status;
    if (status && FEEDBACK_STATUSES.includes(status)) {
      query.status = status;
    }

    const items = await Feedback.find(query)
      .populate('aboutStudent', 'fullName grade section rollNumber')
      .populate('submittedBy', 'name email')
      .populate('assignedTo', 'name')
      .populate('targetTeacher', 'name teachingModule')
      .sort({ submittedAt: -1 })
      .lean();

    res.json({ feedback: items.map(mapStaffListItem) });
  } catch (err) {
    next(err);
  }
}

export async function getStaffFeedbackById(req, res, next) {
  try {
    const item = await loadAccessibleFeedback(req.user, req.params.id);
    if (!item) return res.status(404).json({ message: 'Feedback not found' });

    let changed = false;
    // Set once only: overwriting this on every read would corrupt
    // the response-time measurements reported in the evaluation.
    if (!item.firstViewedAt) {
      item.firstViewedAt = new Date();
      changed = true;
    }
    if (item.status === 'new') {
      item.status = 'viewed';
      changed = true;
    }
    if (changed) await item.save();

    const populated = await Feedback.findById(item._id)
      .populate('aboutStudent', 'fullName grade section rollNumber')
      .populate('submittedBy', 'name email')
      .populate('assignedTo', 'name role')
      .populate('targetTeacher', 'name role teachingModule')
      .populate('replies.authorId', 'name role')
      .lean();

    res.json({ feedback: mapStaffDetail(populated) });
  } catch (err) {
    next(err);
  }
}

export async function addStaffReply(req, res, next) {
  try {
    const item = await loadAccessibleFeedback(req.user, req.params.id);
    if (!item) return res.status(404).json({ message: 'Feedback not found' });

    const isInternalNote = Boolean(req.body.isInternalNote);
    const bodyText = String(req.body.body || '').trim();

    item.replies.push({
      authorId: req.user._id,
      body: bodyText,
      isInternalNote,
      createdAt: new Date(),
    });

    // Only a public reply counts as a response to the parent.
    if (!isInternalNote && !item.respondedAt) {
      item.respondedAt = new Date();
    }

    if (!isInternalNote && item.status === 'viewed') {
      item.status = 'in_review';
    }

    await item.save();

    // Notify the parent only for public replies.
    if (!isInternalNote) {
      const parentId = item.submittedBy?._id || item.submittedBy;
      if (parentId) {
        await Notification.create({
          recipient: parentId,
          type: 'feedback_reply',
          title: 'Reply to your feedback',
          body: 'The school has replied to your feedback.',
          relatedFeedback: item._id,
          isRead: false,
          priority: 'high',
        });
      }
    }

    const populated = await Feedback.findById(item._id)
      .populate('aboutStudent', 'fullName grade section rollNumber')
      .populate('submittedBy', 'name email')
      .populate('assignedTo', 'name role')
      .populate('targetTeacher', 'name role teachingModule')
      .populate('replies.authorId', 'name role')
      .lean();

    res.status(201).json({ feedback: mapStaffDetail(populated) });
  } catch (err) {
    next(err);
  }
}

export async function updateStaffFeedbackStatus(req, res, next) {
  try {
    const item = await loadAccessibleFeedback(req.user, req.params.id);
    if (!item) return res.status(404).json({ message: 'Feedback not found' });

    const { status } = req.body;
    item.status = status;

    if (status === 'resolved' && !item.resolvedAt) {
      item.resolvedAt = new Date();
    }
    if (status !== 'resolved') {
      item.resolvedAt = null;
    }

    await item.save();

    if (status === 'resolved') {
      const parentId = item.submittedBy?._id || item.submittedBy;
      if (parentId) {
        await Notification.create({
          recipient: parentId,
          type: 'feedback_status',
          title: 'Feedback marked resolved',
          body: 'Your feedback has been marked as resolved by the school.',
          relatedFeedback: item._id,
          isRead: false,
          priority: 'normal',
        });
      }
    }

    const populated = await Feedback.findById(item._id)
      .populate('aboutStudent', 'fullName grade section rollNumber')
      .populate('submittedBy', 'name email')
      .populate('assignedTo', 'name role')
      .populate('targetTeacher', 'name role teachingModule')
      .populate('replies.authorId', 'name role')
      .lean();

    res.json({ feedback: mapStaffDetail(populated) });
  } catch (err) {
    next(err);
  }
}

export async function staffOverview(req, res, next) {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admins only' });
    }

    const [userCounts, feedbackCounts, topicCounts, awaitingResponse, pendingUsers] =
      await Promise.all([
        User.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Feedback.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Feedback.aggregate([
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Feedback.countDocuments({
          status: { $in: ['new', 'viewed', 'in_review'] },
          respondedAt: null,
        }),
        User.countDocuments({ status: 'pending', role: 'parent' }),
      ]);

    const statusMap = Object.fromEntries(feedbackCounts.map((r) => [r._id, r.count]));
    const userStatusMap = Object.fromEntries(userCounts.map((r) => [r._id, r.count]));

    const satisfaction = await Feedback.aggregate([
      { $group: { _id: null, avg: { $avg: '$satisfactionRating' }, total: { $sum: 1 } } },
    ]);

    const latest = await Feedback.find({})
      .populate('aboutStudent', 'fullName grade section')
      .populate('submittedBy', 'name email')
      .sort({ submittedAt: -1 })
      .limit(5)
      .lean();

    res.json({
      overview: {
        activeUsers: userStatusMap.active || 0,
        pendingUsers,
        feedbackTotal: satisfaction[0]?.total || 0,
        avgSatisfaction: satisfaction[0]?.avg
          ? Number(satisfaction[0].avg.toFixed(2))
          : null,
        awaitingResponse,
        byStatus: {
          new: statusMap.new || 0,
          viewed: statusMap.viewed || 0,
          in_review: statusMap.in_review || 0,
          resolved: statusMap.resolved || 0,
        },
        byTopic: topicCounts.map((t) => ({ category: t._id, count: t.count })),
        latest: latest.map(mapStaffListItem),
      },
    });
  } catch (err) {
    next(err);
  }
}

export const replyValidators = [
  param('id').isMongoId().withMessage('Invalid feedback id'),
  body('body')
    .trim()
    .notEmpty()
    .withMessage('Reply body is required')
    .isLength({ max: 5000 })
    .withMessage('Reply must be at most 5000 characters'),
  body('isInternalNote').optional().isBoolean(),
  handleValidation,
];

export const statusValidators = [
  param('id').isMongoId().withMessage('Invalid feedback id'),
  body('status')
    .isIn(FEEDBACK_STATUSES)
    .withMessage('Select a valid status'),
  handleValidation,
];

export const idValidators = [
  param('id').isMongoId().withMessage('Invalid feedback id'),
  handleValidation,
];