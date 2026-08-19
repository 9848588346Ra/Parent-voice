import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { body, param, query } from 'express-validator';
import { Notification, User } from '../../infrastructure/database/models/index.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();

function mapNotification(item) {
  return {
    id: String(item._id),
    type: item.type,
    title: item.title,
    body: item.body,
    priority: item.priority,
    isRead: item.isRead,
    relatedFeedback: item.relatedFeedback ? String(item.relatedFeedback) : null,
    createdAt: item.createdAt,
  };
}

router.use(requireAuth);

/** GET /api/notifications?unreadOnly=true */
router.get(
  '/',
  [query('unreadOnly').optional().isIn(['true', 'false']), handleValidation],
  async (req, res, next) => {
    try {
      const filter = { recipient: req.user._id };
      if (req.query.unreadOnly === 'true') filter.isRead = false;

      const notifications = await Notification.find(filter)
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

      res.json({ notifications: notifications.map(mapNotification) });
    } catch (err) {
      next(err);
    }
  }
);

/** GET /api/notifications/unread-count */
router.get('/unread-count', async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });
    res.json({ count });
  } catch (err) {
    next(err);
  }
});

/** POST /api/notifications/admin-alerts */
router.post(
  '/admin-alerts',
  requireRole('admin'),
  [
    body('title').trim().notEmpty().withMessage('Alert title is required').isLength({ max: 200 }),
    body('body').trim().notEmpty().withMessage('Alert message is required').isLength({ max: 1000 }),
    body('audience')
      .isIn(['parents', 'teachers', 'parents_and_teachers'])
      .withMessage('Select a valid audience'),
    body('priority').isIn(['low', 'normal', 'high', 'critical']).withMessage('Select a priority'),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const { title, body: message, audience, priority } = req.body;
      const roles =
        audience === 'parents'
          ? ['parent']
          : audience === 'teachers'
            ? ['teacher']
            : ['parent', 'teacher'];
      const recipients = await User.find({ role: { $in: roles }, status: 'active' })
        .select('_id')
        .lean();

      if (!recipients.length) {
        return res.status(400).json({ message: 'There are no active users in this audience' });
      }

      const campaignId = randomUUID();
      await Notification.insertMany(
        recipients.map((recipient) => ({
          recipient: recipient._id,
          type: 'system',
          title,
          body: message,
          priority,
          sentBy: req.user._id,
          campaignId,
          audience,
        }))
      );

      res.status(201).json({
        message: `Alert sent to ${recipients.length} user${recipients.length === 1 ? '' : 's'}`,
        campaignId,
        recipientCount: recipients.length,
      });
    } catch (err) {
      next(err);
    }
  }
);

/** GET /api/notifications/admin-alerts */
router.get('/admin-alerts', requireRole('admin'), async (req, res, next) => {
  try {
    const campaigns = await Notification.aggregate([
      { $match: { sentBy: req.user._id, campaignId: { $ne: null } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$campaignId',
          title: { $first: '$title' },
          body: { $first: '$body' },
          audience: { $first: '$audience' },
          priority: { $first: '$priority' },
          createdAt: { $first: '$createdAt' },
          recipientCount: { $sum: 1 },
          readCount: { $sum: { $cond: ['$isRead', 1, 0] } },
        },
      },
      { $sort: { createdAt: -1 } },
      { $limit: 100 },
    ]);

    res.json({
      alerts: campaigns.map((item) => ({
        id: item._id,
        title: item.title,
        body: item.body,
        audience: item.audience,
        priority: item.priority,
        createdAt: item.createdAt,
        recipientCount: item.recipientCount,
        readCount: item.readCount,
      })),
    });
  } catch (err) {
    next(err);
  }
});

/** DELETE /api/notifications/admin-alerts/:campaignId */
router.delete(
  '/admin-alerts/:campaignId',
  requireRole('admin'),
  [param('campaignId').isUUID().withMessage('Invalid alert id'), handleValidation],
  async (req, res, next) => {
    try {
      const result = await Notification.deleteMany({
        campaignId: req.params.campaignId,
        sentBy: req.user._id,
      });
      if (!result.deletedCount) {
        return res.status(404).json({ message: 'Sent alert not found' });
      }
      res.json({ message: 'Alert removed', deletedCount: result.deletedCount });
    } catch (err) {
      next(err);
    }
  }
);

/** PATCH /api/notifications/:id/read */
router.patch(
  '/:id/read',
  [param('id').isMongoId().withMessage('Invalid notification id'), handleValidation],
  async (req, res, next) => {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: req.params.id, recipient: req.user._id },
        { $set: { isRead: true } },
        { new: true }
      ).lean();

      if (!notification) {
        return res.status(404).json({ message: 'Notification not found' });
      }

      res.json({ notification: mapNotification(notification) });
    } catch (err) {
      next(err);
    }
  }
);

/** POST /api/notifications/read-all */
router.post('/read-all', async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ message: 'All notifications marked as read', modified: result.modifiedCount });
  } catch (err) {
    next(err);
  }
});

export default router;
