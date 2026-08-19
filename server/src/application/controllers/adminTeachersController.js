import bcrypt from 'bcrypt';
import { body, param, query } from 'express-validator';
import { Student, User } from '../../infrastructure/database/models/index.js';
import { USER_STATUSES } from '../../domain/constants/feedbackCategories.js';
import { handleValidation } from '../../presentation/middleware/validate.js';
import { toPublicUser } from '../../infrastructure/auth/auth.js';

const SALT_ROUNDS = 10;

function mapTeacher(user) {
  return {
    ...toPublicUser(user),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function listTeachers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
    const q = (req.query.q || '').trim();
    const status = req.query.status;

    const filter = { role: 'teacher' };
    if (status && USER_STATUSES.includes(status)) filter.status = status;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { teachingModule: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }

    const [total, teachers] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      teachers: teachers.map(mapTeacher),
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

export async function createTeacher(req, res, next) {
  try {
    const { name, email, password, phone, teachingModule, status } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        message: 'An account with this email already exists',
        errors: { email: 'This email is already registered' },
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const teacher = await User.create({
      name: name.trim(),
      email,
      passwordHash,
      phone: phone || '',
      role: 'teacher',
      teachingModule: String(teachingModule || '').trim(),
      preferredLanguage: 'en',
      status: status && USER_STATUSES.includes(status) ? status : 'active',
    });

    res.status(201).json({
      message: 'Teacher added successfully',
      teacher: mapTeacher(teacher.toObject()),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTeacher(req, res, next) {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    const { name, phone, teachingModule, status } = req.body;

    if (typeof name === 'string' && name.trim()) teacher.name = name.trim();
    if (typeof phone === 'string') teacher.phone = phone.trim();
    if (typeof teachingModule === 'string') teacher.teachingModule = teachingModule.trim();
    if (status && USER_STATUSES.includes(status)) teacher.status = status;

    await teacher.save();
    res.json({
      message: 'Teacher updated',
      teacher: mapTeacher(teacher.toObject()),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteTeacher(req, res, next) {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: 'teacher' });
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    await Student.updateMany({ classTeacher: teacher._id }, { $set: { classTeacher: null } });
    await teacher.deleteOne();

    res.json({ message: 'Teacher removed', id: String(teacher._id) });
  } catch (err) {
    next(err);
  }
}

export const listTeachersValidators = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('q').optional().trim(),
  query('status').optional().isIn(USER_STATUSES),
  handleValidation,
];

export const createTeacherValidators = [
  body('name').trim().notEmpty().withMessage('Full name is required'),
  body('email').trim().isEmail().withMessage('Enter a valid email address').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/\d/)
    .withMessage('Password must include a number')
    .matches(/[^A-Za-z0-9]/)
    .withMessage('Password must include a symbol'),
  body('teachingModule').trim().notEmpty().withMessage('Enter which module they teach'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\+?[0-9\s-]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  body('status').optional().isIn(USER_STATUSES),
  handleValidation,
];

export const updateTeacherValidators = [
  param('id').isMongoId().withMessage('Invalid teacher id'),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('teachingModule').optional().trim().notEmpty().withMessage('Module cannot be empty'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^\+?[0-9\s-]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  body('status').optional().isIn(USER_STATUSES),
  handleValidation,
];

export const deleteTeacherValidators = [
  param('id').isMongoId().withMessage('Invalid teacher id'),
  handleValidation,
];
