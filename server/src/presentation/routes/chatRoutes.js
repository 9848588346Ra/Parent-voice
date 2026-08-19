import { Router } from 'express';
import { body, param } from 'express-validator';
import { Message, Notification, Student, User } from '../../infrastructure/database/models/index.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();

function mapUser(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    teachingModule: user.teachingModule || '',
  };
}

function mapMessage(message, currentUserId) {
  return {
    id: String(message._id),
    body: message.body,
    isRead: message.isRead,
    createdAt: message.createdAt,
    mine: String(message.sender._id || message.sender) === String(currentUserId),
    sender: mapUser(message.sender),
    recipient: mapUser(message.recipient),
    relatedStudent: message.relatedStudent
      ? {
          id: String(message.relatedStudent._id || message.relatedStudent),
          fullName: message.relatedStudent.fullName,
        }
      : null,
  };
}

async function assertCanChat(currentUser, partner) {
  if (!partner || partner.status !== 'active') {
    return { ok: false, status: 404, message: 'User not found' };
  }

  if (currentUser.role === 'parent' && partner.role !== 'teacher') {
    return { ok: false, status: 403, message: 'Parents can only chat with teachers' };
  }
  if (currentUser.role === 'teacher' && partner.role !== 'parent') {
    return { ok: false, status: 403, message: 'Teachers can only chat with parents' };
  }
  if (!['parent', 'teacher'].includes(currentUser.role)) {
    return { ok: false, status: 403, message: 'Chat is only available for parents and teachers' };
  }

  return { ok: true };
}

router.use(requireAuth, requireRole('parent', 'teacher'));

/** GET /api/chat/contacts */
router.get('/contacts', async (req, res, next) => {
  try {
    let contacts = [];

    if (req.user.role === 'parent') {
      contacts = await User.find({ role: 'teacher', status: 'active' })
        .select('name email teachingModule role')
        .sort({ name: 1 })
        .lean();
    } else {
      const classStudents = await Student.find({ classTeacher: req.user._id })
        .select('linkedParents')
        .lean();
      const classParentIds = [
        ...new Set(
          classStudents.flatMap((student) =>
            (student.linkedParents || []).map((id) => String(id))
          )
        ),
      ];

      // Prefer class parents; fall back to all active parents so chat still works
      // before class-teacher assignments are set up.
      const parentFilter = classParentIds.length
        ? { _id: { $in: classParentIds }, role: 'parent', status: 'active' }
        : { role: 'parent', status: 'active' };

      contacts = await User.find(parentFilter)
        .select('name email role relationshipToStudent')
        .sort({ name: 1 })
        .lean();
    }

    res.json({
      contacts: contacts.map((user) => ({
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        teachingModule: user.teachingModule || '',
        relationshipToStudent: user.relationshipToStudent || '',
      })),
    });
  } catch (err) {
    next(err);
  }
});

/** GET /api/chat/conversations */
router.get('/conversations', async (req, res, next) => {
  try {
    const userId = req.user._id;
    const messages = await Message.find({
      $or: [{ sender: userId }, { recipient: userId }],
    })
      .populate('sender', 'name email role teachingModule')
      .populate('recipient', 'name email role teachingModule')
      .sort({ createdAt: -1 })
      .lean();

    const byPartner = new Map();
    for (const message of messages) {
      const partner =
        String(message.sender._id) === String(userId) ? message.recipient : message.sender;
      const partnerId = String(partner._id);
      if (byPartner.has(partnerId)) continue;

      const unreadCount = await Message.countDocuments({
        sender: partner._id,
        recipient: userId,
        isRead: false,
      });

      byPartner.set(partnerId, {
        partner: mapUser(partner),
        lastMessage: {
          id: String(message._id),
          body: message.body,
          createdAt: message.createdAt,
          mine: String(message.sender._id) === String(userId),
          isRead: message.isRead,
        },
        unreadCount,
      });
    }

    res.json({ conversations: [...byPartner.values()] });
  } catch (err) {
    next(err);
  }
});

/** GET /api/chat/conversations/:partnerId */
router.get(
  '/conversations/:partnerId',
  [param('partnerId').isMongoId().withMessage('Invalid partner id'), handleValidation],
  async (req, res, next) => {
    try {
      const partner = await User.findById(req.params.partnerId).lean();
      const gate = await assertCanChat(req.user, partner);
      if (!gate.ok) return res.status(gate.status).json({ message: gate.message });

      const messages = await Message.find({
        $or: [
          { sender: req.user._id, recipient: partner._id },
          { sender: partner._id, recipient: req.user._id },
        ],
      })
        .populate('sender', 'name email role teachingModule')
        .populate('recipient', 'name email role teachingModule')
        .populate('relatedStudent', 'fullName')
        .sort({ createdAt: 1 })
        .limit(200)
        .lean();

      await Message.updateMany(
        { sender: partner._id, recipient: req.user._id, isRead: false },
        { $set: { isRead: true } }
      );

      res.json({
        partner: mapUser(partner),
        messages: messages.map((message) => mapMessage(message, req.user._id)),
      });
    } catch (err) {
      next(err);
    }
  }
);

/** POST /api/chat/messages */
router.post(
  '/messages',
  [
    body('recipientId').isMongoId().withMessage('Select a recipient'),
    body('body')
      .trim()
      .notEmpty()
      .withMessage('Message cannot be empty')
      .isLength({ max: 2000 })
      .withMessage('Message is too long'),
    body('relatedStudentId')
      .optional({ values: 'falsy' })
      .isMongoId()
      .withMessage('Invalid student id'),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const partner = await User.findById(req.body.recipientId);
      const gate = await assertCanChat(req.user, partner);
      if (!gate.ok) return res.status(gate.status).json({ message: gate.message });

      let relatedStudent = null;
      if (req.body.relatedStudentId) {
        const student = await Student.findById(req.body.relatedStudentId).lean();
        if (!student) {
          return res.status(404).json({ message: 'Student not found' });
        }

        if (req.user.role === 'parent') {
          const linked = (student.linkedParents || []).some(
            (id) => String(id) === String(req.user._id)
          );
          if (!linked) {
            return res
              .status(403)
              .json({ message: 'You can only mention your linked students' });
          }
        }

        relatedStudent = student._id;
      }

      const message = await Message.create({
        sender: req.user._id,
        recipient: partner._id,
        body: req.body.body.trim(),
        relatedStudent,
      });

      await Notification.create({
        recipient: partner._id,
        type: 'message',
        title: 'New message',
        body: `${req.user.name} sent you a message.`,
        priority: 'normal',
      });

      const populated = await Message.findById(message._id)
        .populate('sender', 'name email role teachingModule')
        .populate('recipient', 'name email role teachingModule')
        .populate('relatedStudent', 'fullName')
        .lean();

      res.status(201).json({ message: mapMessage(populated, req.user._id) });
    } catch (err) {
      next(err);
    }
  }
);

/** GET /api/chat/unread-count */
router.get('/unread-count', async (req, res, next) => {
  try {
    const count = await Message.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });
    res.json({ count });
  } catch (err) {
    next(err);
  }
});

export default router;
