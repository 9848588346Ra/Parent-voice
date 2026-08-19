import { body, param, query } from 'express-validator';
import { Student } from '../../infrastructure/database/models/index.js';
import { handleValidation } from '../../presentation/middleware/validate.js';

function mapStudent(s) {
  return {
    id: String(s._id),
    fullName: s.fullName,
    grade: s.grade,
    section: s.section,
    rollNumber: s.rollNumber,
    admissionNumber: s.admissionNumber,
    academicSession: s.academicSession,
    currentTerm: s.currentTerm || '',
    currentGpa: s.currentGpa,
    previousGpa: s.previousGpa,
    attendancePercent: s.attendancePercent,
    gpaTrend: (s.gpaTrend || []).map((point) => ({ term: point.term, gpa: point.gpa })),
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
    linkedParents: (s.linkedParents || []).map((p) => ({
      id: String(p._id),
      name: p.name,
      email: p.email,
      relationshipToStudent: p.relationshipToStudent,
    })),
    createdAt: s.createdAt,
  };
}

export async function listStudents(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
    const q = (req.query.q || '').trim();

    const filter = {};
    if (q) {
      filter.$or = [
        { fullName: { $regex: q, $options: 'i' } },
        { admissionNumber: { $regex: q, $options: 'i' } },
        { grade: { $regex: q, $options: 'i' } },
        { section: { $regex: q, $options: 'i' } },
      ];
    }

    const [total, students] = await Promise.all([
      Student.countDocuments(filter),
      Student.find(filter)
        .populate('classTeacher', 'name')
        .populate('linkedParents', 'name email relationshipToStudent')
        .sort({ grade: 1, section: 1, fullName: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    res.json({
      students: students.map(mapStudent),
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

export async function createStudent(req, res, next) {
  try {
    const {
      fullName,
      grade,
      section,
      rollNumber,
      admissionNumber,
      academicSession,
      currentGpa,
      attendancePercent,
    } = req.body;

    const existing = await Student.findOne({
      admissionNumber: admissionNumber.trim(),
    });
    if (existing) {
      return res.status(409).json({
        message: 'A student with this admission number already exists',
        errors: { admissionNumber: 'Admission number must be unique' },
      });
    }

    const student = await Student.create({
      fullName: fullName.trim(),
      grade: String(grade).trim(),
      section: String(section).trim(),
      rollNumber: String(rollNumber).trim(),
      admissionNumber: admissionNumber.trim(),
      academicSession: academicSession?.trim() || '2082 B.S. (2025-26)',
      currentGpa:
        currentGpa === '' || currentGpa === undefined || currentGpa === null
          ? null
          : Number(currentGpa),
      attendancePercent:
        attendancePercent === '' ||
        attendancePercent === undefined ||
        attendancePercent === null
          ? null
          : Number(attendancePercent),
      linkedParents: [],
    });

    const populated = await Student.findById(student._id)
      .populate('classTeacher', 'name')
      .populate('linkedParents', 'name email relationshipToStudent')
      .lean();

    res.status(201).json({ student: mapStudent(populated) });
  } catch (err) {
    next(err);
  }
}

function toNullableNumber(value) {
  if (value === '' || value === undefined || value === null) return null;
  return Number(value);
}

export async function updateStudentProgress(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const {
      currentGpa,
      previousGpa,
      attendancePercent,
      currentTerm,
      gpaTrend,
      subjectResults,
      missingWork,
    } = req.body;

    if (currentGpa !== undefined) student.currentGpa = toNullableNumber(currentGpa);
    if (previousGpa !== undefined) student.previousGpa = toNullableNumber(previousGpa);
    if (attendancePercent !== undefined) {
      student.attendancePercent = toNullableNumber(attendancePercent);
    }
    if (typeof currentTerm === 'string') student.currentTerm = currentTerm.trim();

    if (Array.isArray(gpaTrend)) {
      student.gpaTrend = gpaTrend
        .filter((point) => point && String(point.term || '').trim())
        .map((point) => ({
          term: String(point.term).trim(),
          gpa: Number(point.gpa),
        }));
    }

    if (Array.isArray(subjectResults)) {
      student.subjectResults = subjectResults
        .filter((item) => item && String(item.subject || '').trim())
        .map((item) => ({
          subject: String(item.subject).trim(),
          teacherName: String(item.teacherName || '').trim(),
          grade: String(item.grade || '').trim(),
          percentage: toNullableNumber(item.percentage),
        }));
    }

    if (Array.isArray(missingWork)) {
      student.missingWork = missingWork
        .filter(
          (item) => item && String(item.subject || '').trim() && String(item.title || '').trim()
        )
        .map((item) => ({
          subject: String(item.subject).trim(),
          title: String(item.title).trim(),
          dueDate: item.dueDate ? new Date(item.dueDate) : null,
        }));
    }

    await student.save();

    const populated = await Student.findById(student._id)
      .populate('classTeacher', 'name')
      .populate('linkedParents', 'name email relationshipToStudent')
      .lean();

    res.json({ message: 'Progress updated', student: mapStudent(populated) });
  } catch (err) {
    next(err);
  }
}

export async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    res.json({ message: 'Student removed', id: String(student._id) });
  } catch (err) {
    next(err);
  }
}

export const listStudentsValidators = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('q').optional().trim(),
  handleValidation,
];

export const createStudentValidators = [
  body('fullName').trim().notEmpty().withMessage('Student full name is required'),
  body('grade').trim().notEmpty().withMessage('Grade is required'),
  body('section').trim().notEmpty().withMessage('Section is required'),
  body('rollNumber').trim().notEmpty().withMessage('Roll number is required'),
  body('admissionNumber').trim().notEmpty().withMessage('Admission number is required'),
  body('academicSession').optional({ values: 'falsy' }).trim(),
  body('currentGpa')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 4 })
    .withMessage('GPA must be between 0 and 4'),
  body('attendancePercent')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0, max: 100 })
    .withMessage('Attendance must be between 0 and 100'),
  handleValidation,
];

export const deleteStudentValidators = [
  param('id').isMongoId().withMessage('Invalid student id'),
  handleValidation,
];

export const updateProgressValidators = [
  param('id').isMongoId().withMessage('Invalid student id'),
  body('currentGpa')
    .optional({ nullable: true, values: 'falsy' })
    .isFloat({ min: 0, max: 4 })
    .withMessage('GPA must be between 0 and 4'),
  body('previousGpa')
    .optional({ nullable: true, values: 'falsy' })
    .isFloat({ min: 0, max: 4 })
    .withMessage('Previous GPA must be between 0 and 4'),
  body('attendancePercent')
    .optional({ nullable: true, values: 'falsy' })
    .isFloat({ min: 0, max: 100 })
    .withMessage('Attendance must be between 0 and 100'),
  body('currentTerm').optional({ values: 'falsy' }).trim().isLength({ max: 60 }),
  body('gpaTrend').optional().isArray().withMessage('GPA trend must be a list'),
  body('gpaTrend.*.gpa')
    .optional()
    .isFloat({ min: 0, max: 4 })
    .withMessage('Each GPA point must be between 0 and 4'),
  body('subjectResults').optional().isArray().withMessage('Subjects must be a list'),
  body('subjectResults.*.percentage')
    .optional({ nullable: true, values: 'falsy' })
    .isFloat({ min: 0, max: 100 })
    .withMessage('Subject percentage must be between 0 and 100'),
  body('missingWork').optional().isArray().withMessage('Missing work must be a list'),
  handleValidation,
];
