import { Router } from 'express';
import { Student, User } from '../../infrastructure/database/models/index.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

function mapStudent(s) {
  return {
    id: String(s._id),
    fullName: s.fullName,
    grade: s.grade,
    section: s.section,
    rollNumber: s.rollNumber,
    admissionNumber: s.admissionNumber,
    academicSession: s.academicSession,
    currentGpa: s.currentGpa,
    attendancePercent: s.attendancePercent,
    classTeacher: s.classTeacher
      ? { id: String(s.classTeacher._id), name: s.classTeacher.name }
      : null,
    linkedParents: (s.linkedParents || []).map((p) => ({
      id: String(p._id),
      name: p.name,
      email: p.email,
      relationshipToStudent: p.relationshipToStudent,
    })),
  };
}

/**
 * GET /api/students/mine
 * Parents may read only the students linked to their own account.
 */
router.get('/mine', requireAuth, requireRole('parent'), async (req, res, next) => {
  try {
    const students = await Student.find({ linkedParents: req.user._id })
      .populate('classTeacher', 'name email')
      .sort({ grade: 1, fullName: 1 })
      .lean();

    res.json({
      students: students.map((s) => ({
        id: String(s._id),
        fullName: s.fullName,
        grade: s.grade,
        section: s.section,
        rollNumber: s.rollNumber,
        academicSession: s.academicSession,
        currentGpa: s.currentGpa,
        attendancePercent: s.attendancePercent,
        classTeacher: s.classTeacher
          ? { id: String(s.classTeacher._id), name: s.classTeacher.name }
          : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/students/mine/progress
 * Academic progress detail for each linked student.
 */
router.get('/mine/progress', requireAuth, requireRole('parent'), async (req, res, next) => {
  try {
    const students = await Student.find({ linkedParents: req.user._id })
      .populate('classTeacher', 'name email teachingModule')
      .sort({ grade: 1, fullName: 1 })
      .lean();

    res.json({
      students: students.map((s) => ({
        id: String(s._id),
        fullName: s.fullName,
        grade: s.grade,
        section: s.section,
        rollNumber: s.rollNumber,
        academicSession: s.academicSession,
        currentTerm: s.currentTerm || '',
        currentGpa: s.currentGpa,
        previousGpa: s.previousGpa,
        attendancePercent: s.attendancePercent,
        gpaTrend: (s.gpaTrend || []).map((point) => ({
          term: point.term,
          gpa: point.gpa,
        })),
        subjectResults: (s.subjectResults || []).map((item) => ({
          subject: item.subject,
          teacherName: item.teacherName,
          grade: item.grade,
          percentage: item.percentage,
        })),
        missingWork: (s.missingWork || []).map((item) => ({
          id: String(item._id),
          subject: item.subject,
          title: item.title,
          dueDate: item.dueDate,
        })),
        classTeacher: s.classTeacher
          ? { id: String(s.classTeacher._id), name: s.classTeacher.name }
          : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

/** GET /api/students/subject-teachers */
router.get(
  '/subject-teachers',
  requireAuth,
  requireRole('parent'),
  async (_req, res, next) => {
    try {
      const teachers = await User.find({
        role: 'teacher',
        status: 'active',
        teachingModule: { $ne: '' },
      })
        .select('name teachingModule')
        .sort({ teachingModule: 1, name: 1 })
        .lean();

      res.json({
        teachers: teachers.map((teacher) => ({
          id: String(teacher._id),
          name: teacher.name,
          subject: teacher.teachingModule,
        })),
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/students/class
 * Teachers see only students where they are the classTeacher.
 */
router.get('/class', requireAuth, requireRole('teacher'), async (req, res, next) => {
  try {
    const students = await Student.find({ classTeacher: req.user._id })
      .populate('linkedParents', 'name email relationshipToStudent')
      .sort({ grade: 1, section: 1, rollNumber: 1 })
      .lean();

    res.json({ students: students.map(mapStudent) });
  } catch (err) {
    next(err);
  }
});

export default router;
