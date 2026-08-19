import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import {
  addStaffReply,
  getStaffFeedbackById,
  idValidators,
  listStaffFeedback,
  replyValidators,
  staffOverview,
  statusValidators,
  updateStaffFeedbackStatus,
} from '../../application/controllers/staffFeedbackController.js';
import {
  inviteUser,
  inviteUserValidators,
  listUsers,
  listUsersValidators,
  updateUser,
  updateUserValidators,
} from '../../application/controllers/adminUsersController.js';
import { getAnalytics } from '../../application/controllers/analyticsController.js';
import {
  createStudent,
  createStudentValidators,
  deleteStudent,
  deleteStudentValidators,
  listStudents,
  listStudentsValidators,
  updateProgressValidators,
  updateStudentProgress,
} from '../../application/controllers/adminStudentsController.js';
import {
  createTeacher,
  createTeacherValidators,
  deleteTeacher,
  deleteTeacherValidators,
  listTeachers,
  listTeachersValidators,
  updateTeacher,
  updateTeacherValidators,
} from '../../application/controllers/adminTeachersController.js';

const router = Router();

router.use(requireAuth, requireRole('teacher', 'admin'));

router.get('/overview', requireRole('admin'), staffOverview);
router.get('/analytics', requireRole('admin'), getAnalytics);

router.get('/users', requireRole('admin'), listUsersValidators, listUsers);
router.post('/users', requireRole('admin'), inviteUserValidators, inviteUser);
router.patch('/users/:id', requireRole('admin'), updateUserValidators, updateUser);

router.get('/teachers', requireRole('admin'), listTeachersValidators, listTeachers);
router.post('/teachers', requireRole('admin'), createTeacherValidators, createTeacher);
router.patch('/teachers/:id', requireRole('admin'), updateTeacherValidators, updateTeacher);
router.delete('/teachers/:id', requireRole('admin'), deleteTeacherValidators, deleteTeacher);

router.get('/students', requireRole('admin'), listStudentsValidators, listStudents);
router.post('/students', requireRole('admin'), createStudentValidators, createStudent);
router.patch(
  '/students/:id/progress',
  requireRole('admin'),
  updateProgressValidators,
  updateStudentProgress
);
router.delete('/students/:id', requireRole('admin'), deleteStudentValidators, deleteStudent);

router.get('/feedback', listStaffFeedback);
router.get('/feedback/:id', idValidators, getStaffFeedbackById);
router.post('/feedback/:id/replies', replyValidators, addStaffReply);
router.patch('/feedback/:id/status', statusValidators, updateStaffFeedbackStatus);

export default router;
