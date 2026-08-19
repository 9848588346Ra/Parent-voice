import bcrypt from 'bcrypt';
import { body, param, query } from 'express-validator';
import { User } from '../../infrastructure/database/models/index.js';
import { USER_ROLES, USER_STATUSES } from '../../domain/constants/feedbackCategories.js';
import { handleValidation } from '../../presentation/middleware/validate.js';
import { toPublicUser } from '../../infrastructure/auth/auth.js';

const SALT_ROUNDS = 10;

function mapAdminUser(user) {
  return {
    ...toPublicUser(user),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function listUsers(req, res, next) {
  try {
    const filter = {};
    const role = req.query.role;
    const status = req.query.status;
    const q = (req.query.q || '').trim();

    if (role && USER_ROLES.includes(role)) filter.role = role;
    if (status && USER_STATUSES.includes(status)) filter.status = status;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      users: users.map(mapAdminUser),
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function inviteUser(req, res, next) {
  try {
    const { name, email, password, role, phone, relationshipToStudent, teachingModule, status } =
      req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        message: 'An account with this email already exists',
        errors: { email: 'This email is already registered' },
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const initialStatus =
      status && USER_STATUSES.includes(status)
        ? status
        : role === 'parent'
          ? 'pending'
          : 'active';

    const user = await User.create({
      name,
      email,
      passwordHash,
      phone: phone || '',
      role,
      relationshipToStudent: relationshipToStudent || '',
      teachingModule: role === 'teacher' ? String(teachingModule || '').trim() : '',
      preferredLanguage: 'en',
      status: initialStatus,
    });

    res.status(201).json({
      message: 'User created successfully',
      user: mapAdminUser(user.toObject()),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { status, role, name, phone, relationshipToStudent } = req.body;

    if (String(user._id) === String(req.user._id)) {
      if (status === 'suspended') {
        return res.status(400).json({ message: 'You cannot suspend your own account' });
      }
      if (role && role !== user.role) {
        return res.status(400).json({ message: 'You cannot change your own role' });
      }
    }

    if (role && role !== user.role) {
      if (user.role === 'admin' && role !== 'admin') {
        const otherAdmins = await User.countDocuments({
          role: 'admin',
          status: 'active',
          _id: { $ne: user._id },
        });
        if (otherAdmins === 0) {
          return res
            .status(400)
            .json({ message: 'Cannot change role of the only active admin' });
        }
      }
      user.role = role;
    }

    if (status) {
      if (user.role === 'admin' && status !== 'active') {
        const otherAdmins = await User.countDocuments({
          role: 'admin',
          status: 'active',
          _id: { $ne: user._id },
        });
        if (otherAdmins === 0) {
          return res
            .status(400)
            .json({ message: 'Cannot deactivate the only active admin' });
        }
      }
      user.status = status;
    }

    if (typeof name === 'string' && name.trim()) user.name = name.trim();
    if (typeof phone === 'string') user.phone = phone.trim();
    if (typeof relationshipToStudent === 'string') {
      user.relationshipToStudent = relationshipToStudent.trim();
    }

    await user.save();
    res.json({ user: mapAdminUser(user.toObject()), message: 'User updated' });
  } catch (err) {
    next(err);
  }
}

export const listUsersValidators = [
  query('role').optional().isIn(USER_ROLES),
  query('status').optional().isIn(USER_STATUSES),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  handleValidation,
];

export const inviteUserValidators = [
  body('name').trim().notEmpty().withMessage('Full name is required'),
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/\d/)
    .withMessage('Password must include a number')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must include a symbol'),
  body('role').isIn(USER_ROLES).withMessage('Select a valid role'),
  body('status').optional().isIn(USER_STATUSES),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\+?[0-9\s-]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  body('relationshipToStudent').optional({ values: 'falsy' }).trim(),
  handleValidation,
];

export const updateUserValidators = [
  param('id').isMongoId().withMessage('Invalid user id'),
  body('status').optional().isIn(USER_STATUSES),
  body('role').optional().isIn(USER_ROLES),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\+?[0-9\s-]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  handleValidation,
];
