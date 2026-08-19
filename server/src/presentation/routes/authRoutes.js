import { Router } from 'express';
import { body } from 'express-validator';
import { handleValidation } from '../middleware/validate.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { login, logout, me, register, changePassword } from '../../application/controllers/authController.js';

const router = Router();

const passwordRules = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters')
  .matches(/\d/)
  .withMessage('Password must include a number')
  .matches(/[^A-Za-z0-9]/)
  .withMessage('Password must include a symbol');

router.post(
  '/register',
  [
    body('role')
      .optional()
      .isIn(['parent', 'teacher'])
      .withMessage('Role must be parent or teacher'),
    body('name').trim().notEmpty().withMessage('Full name is required'),
    body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
    passwordRules,
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .matches(/^\+?[0-9\s-]{7,20}$/)
      .withMessage('Enter a valid phone number'),
    body('relationshipToStudent')
      .if(body('role').not().equals('teacher'))
      .optional({ values: 'falsy' })
      .trim(),
    body('childFullName')
      .if((value, { req }) => (req.body.role || 'parent') !== 'teacher')
      .trim()
      .notEmpty()
      .withMessage('Enter your child\'s full name')
      .isLength({ max: 120 })
      .withMessage('Child name is too long'),
    body('teachingModule')
      .if((value, { req }) => req.body.role === 'teacher')
      .trim()
      .notEmpty()
      .withMessage('Enter which module you teach')
      .isLength({ max: 120 })
      .withMessage('Module name is too long'),
    handleValidation,
  ],
  register
);

router.post(
  '/login',
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email or username is required')
      .customSanitizer((value) => String(value).toLowerCase()),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidation,
  ],
  login
);

router.post('/logout', logout);
router.get('/me', requireAuth, me);

router.post(
  '/change-password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 4 })
      .withMessage('New password must be at least 4 characters'),
    body('confirmPassword')
      .custom((value, { req }) => value === req.body.newPassword)
      .withMessage('Passwords do not match'),
    handleValidation,
  ],
  changePassword
);

export default router;
