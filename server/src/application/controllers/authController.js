import bcrypt from 'bcrypt';
import { Student, User } from '../../infrastructure/database/models/index.js';
import {
  clearAuthCookie,
  setAuthCookie,
  signToken,
  toPublicUser,
} from '../../infrastructure/auth/auth.js';

const SALT_ROUNDS = 10;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      phone,
      relationshipToStudent,
      preferredLanguage,
      childFullName,
      teachingModule,
      role: requestedRole,
    } = req.body;

    const role = requestedRole === 'teacher' ? 'teacher' : 'parent';
    const moduleName = String(teachingModule || '').trim();

    let linkedStudent = null;

    if (role === 'teacher' && !moduleName) {
      return res.status(400).json({
        message: 'Teaching module is required',
        errors: { teachingModule: 'Enter which module you teach' },
      });
    }

    if (role === 'parent') {
      const childName = String(childFullName || '').trim();
      if (!childName) {
        return res.status(400).json({
          message: 'Child full name is required',
          errors: { childFullName: 'Enter your child\'s full name' },
        });
      }

      const student = await Student.findOne({
        fullName: { $regex: `^${escapeRegex(childName)}$`, $options: 'i' },
      });

      if (!student) {
        return res.status(404).json({
          message: 'There is no child with this name in the school records',
          errors: {
            childFullName: 'There is no children name matching this student in the database',
          },
        });
      }

      linkedStudent = student;
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        message: 'An account with this email already exists',
        errors: { email: 'This email is already registered' },
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({
      name,
      email,
      passwordHash,
      phone: phone || '',
      role,
      relationshipToStudent: role === 'parent' ? relationshipToStudent || '' : '',
      teachingModule: role === 'teacher' ? moduleName : '',
      preferredLanguage: preferredLanguage || 'en',
      status: 'pending',
    });

    if (linkedStudent) {
      if (!linkedStudent.linkedParents.some((id) => String(id) === String(user._id))) {
        linkedStudent.linkedParents.push(user._id);
        await linkedStudent.save();
      }
    }

    const message =
      role === 'teacher'
        ? 'Teacher account created. The school office will verify your details before you can sign in.'
        : 'Account created and linked to your child. The school office will verify your details before you can sign in.';

    res.status(201).json({
      message,
      user: toPublicUser(user),
      ...(linkedStudent
        ? {
            linkedStudent: {
              id: String(linkedStudent._id),
              fullName: linkedStudent.fullName,
              grade: linkedStudent.grade,
              section: linkedStudent.section,
            },
          }
        : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Incorrect email or password' });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ message: 'Incorrect email or password' });
    }

    if (user.status === 'pending') {
      return res
        .status(403)
        .json({ message: 'This account is awaiting verification by the school office' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'This account is suspended' });
    }

    user.lastActive = new Date();
    await user.save();

    setAuthCookie(res, signToken(user));

    res.json({ user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Signed out' });
}

export async function me(req, res) {
  res.json({ user: toPublicUser(req.user) });
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return res.status(400).json({
        message: 'Current password is incorrect',
        errors: { currentPassword: 'Current password is incorrect' },
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: 'New password must be different from the current password',
        errors: { newPassword: 'Choose a different password' },
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}
