import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  createFeedback,
  createFeedbackValidators,
  getMineById,
  idParamValidators,
  listMine,
} from '../../application/controllers/feedbackController.js';

const router = Router();

router.get('/mine', requireAuth, requireRole('parent'), listMine);
router.get('/:id', requireAuth, requireRole('parent'), idParamValidators, getMineById);
router.post(
  '/',
  requireAuth,
  requireRole('parent'),
  createFeedbackValidators,
  createFeedback
);

export default router;
