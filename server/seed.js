import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from './src/infrastructure/config/db.js';
import { User, Student, Feedback, Notification } from './src/infrastructure/database/models/index.js';

const SALT_ROUNDS = 10;

async function clearCollections() {
  await Promise.all([
    Notification.deleteMany({}),
    Feedback.deleteMany({}),
    Student.deleteMany({}),
    User.deleteMany({}),
  ]);
}

async function seed() {
  console.log('Starting development seed (ParentVoice)…');

  await connectDB();
  await clearCollections();

  const passwordHash = await bcrypt.hash('Password1!', SALT_ROUNDS);
  const adminPasswordHash = await bcrypt.hash('admin', SALT_ROUNDS);

  const [admin, teacher, parentA, parentB] = await User.create([
    {
      name: 'School Administrator',
      email: 'admin',
      passwordHash: adminPasswordHash,
      phone: '+977 1-4000000',
      role: 'admin',
      preferredLanguage: 'en',
      status: 'active',
      lastActive: new Date(),
    },
    {
      name: 'Class Teacher',
      email: 'teacher@parentvoice.local',
      passwordHash,
      phone: '+977 98-10000001',
      role: 'teacher',
      teachingModule: 'Mathematics',
      preferredLanguage: 'en',
      status: 'active',
      lastActive: new Date(),
    },
    {
      name: 'Parent Alpha',
      email: 'parent.a@parentvoice.local',
      passwordHash,
      phone: '+977 98-20000001',
      role: 'parent',
      relationshipToStudent: 'Mother / Legal Guardian',
      preferredLanguage: 'en',
      status: 'active',
      lastActive: new Date(),
    },
    {
      name: 'Parent Beta',
      email: 'parent.b@parentvoice.local',
      passwordHash,
      phone: '+977 98-20000002',
      role: 'parent',
      relationshipToStudent: 'Father / Legal Guardian',
      preferredLanguage: 'ne',
      status: 'active',
      lastActive: new Date(),
    },
  ]);

  const students = await Student.create([
    {
      fullName: 'Raj Karki',
      grade: '8',
      section: 'A',
      rollNumber: '01',
      admissionNumber: 'SEED-2082-0001',
      linkedParents: [parentA._id],
      classTeacher: teacher._id,
      currentGpa: 3.4,
      attendancePercent: 92,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Ram Karki',
      grade: '5',
      section: 'B',
      rollNumber: '09',
      admissionNumber: 'SEED-2082-0002',
      linkedParents: [parentA._id],
      classTeacher: teacher._id,
      currentGpa: 3.1,
      attendancePercent: 88,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Rosn Lamichanne',
      grade: '8',
      section: 'A',
      rollNumber: '21',
      admissionNumber: 'SEED-2082-0003',
      linkedParents: [parentB._id],
      classTeacher: teacher._id,
      currentGpa: 3.6,
      attendancePercent: 95,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Bisnu Bhudhathoki',
      grade: '7',
      section: 'A',
      rollNumber: '05',
      admissionNumber: 'SEED-2082-0004',
      linkedParents: [],
      classTeacher: teacher._id,
      currentGpa: 3.2,
      attendancePercent: 90,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Sita Gurung',
      grade: '6',
      section: 'B',
      rollNumber: '12',
      admissionNumber: 'SEED-2082-0005',
      linkedParents: [],
      classTeacher: teacher._id,
      currentGpa: 3.5,
      attendancePercent: 94,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Anisha Thapa',
      grade: '9',
      section: 'A',
      rollNumber: '03',
      admissionNumber: 'SEED-2082-0006',
      linkedParents: [],
      classTeacher: teacher._id,
      currentGpa: 3.8,
      attendancePercent: 97,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Prakash Adhikari',
      grade: '8',
      section: 'B',
      rollNumber: '17',
      admissionNumber: 'SEED-2082-0007',
      linkedParents: [],
      classTeacher: teacher._id,
      currentGpa: 2.9,
      attendancePercent: 85,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Nisha Shrestha',
      grade: '4',
      section: 'A',
      rollNumber: '08',
      admissionNumber: 'SEED-2082-0008',
      linkedParents: [],
      classTeacher: teacher._id,
      currentGpa: 3.3,
      attendancePercent: 91,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Kabir Magar',
      grade: '10',
      section: 'A',
      rollNumber: '11',
      admissionNumber: 'SEED-2082-0009',
      linkedParents: [],
      classTeacher: teacher._id,
      currentGpa: 3.7,
      attendancePercent: 93,
      academicSession: '2082 B.S. (2025-26)',
    },
    {
      fullName: 'Aayush Poudel',
      grade: '7',
      section: 'B',
      rollNumber: '15',
      admissionNumber: 'SEED-2082-0010',
      linkedParents: [],
      classTeacher: teacher._id,
      currentGpa: 3.0,
      attendancePercent: 87,
      academicSession: '2082 B.S. (2025-26)',
    },
  ]);

  const [student1, , student3] = students;
  const feedbackDocs = await Feedback.create([
    {
      submittedBy: parentA._id,
      aboutStudent: student1._id,
      scope: 'child_specific',
      category: 'Academic progress',
      satisfactionRating: 4,
      subject: 'Mathematics terminal performance',
      description:
        'Requesting clarification on the second terminal maths assessment and suggested home practice.',
      isAnonymous: false,
      status: 'new',
      assignedTo: null,
      submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 26),
    },
    {
      submittedBy: parentA._id,
      aboutStudent: null,
      scope: 'institutional',
      category: 'Transport',
      satisfactionRating: 2,
      subject: 'Morning bus delay',
      description:
        'The Lazimpat route has been arriving late; children are missing morning assembly.',
      isAnonymous: false,
      status: 'in_review',
      assignedTo: admin._id,
      firstViewedAt: new Date(Date.now() - 1000 * 60 * 60 * 20),
      submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 22),
      replies: [
        {
          authorId: admin._id,
          body: 'Escalated to transport coordinator. Investigating route timings.',
          isInternalNote: false,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
        },
        {
          authorId: admin._id,
          body: 'Internal: check contractor SLA for Lazimpat morning run.',
          isInternalNote: true,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 17),
        },
      ],
      respondedAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
    },
    {
      submittedBy: parentB._id,
      aboutStudent: student3._id,
      scope: 'child_specific',
      category: 'Learning support needed',
      satisfactionRating: 5,
      subject: 'Remedial science support',
      description:
        'The remedial sessions have helped; please continue after terminal exams.',
      isAnonymous: true,
      status: 'resolved',
      assignedTo: teacher._id,
      firstViewedAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
      respondedAt: new Date(Date.now() - 1000 * 60 * 60 * 60),
      resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
      submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 80),
      replies: [
        {
          authorId: teacher._id,
          body: 'Thank you. Remedial classes will continue through Poush.',
          isInternalNote: false,
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 60),
        },
      ],
    },
    {
      submittedBy: parentB._id,
      aboutStudent: null,
      scope: 'institutional',
      category: 'School environment & facilities',
      satisfactionRating: 3,
      subject: 'Drinking water filters',
      description: 'Second-floor drinking water filters need servicing.',
      isAnonymous: false,
      status: 'viewed',
      assignedTo: admin._id,
      firstViewedAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
      submittedAt: new Date(Date.now() - 1000 * 60 * 60 * 10),
    },
  ]);

  await Notification.create([
    {
      recipient: admin._id,
      type: 'feedback_submitted',
      title: 'New feedback submitted',
      body: 'A parent submitted feedback in category Academic progress.',
      relatedFeedback: feedbackDocs[0]._id,
      isRead: false,
      priority: 'normal',
    },
    {
      recipient: parentA._id,
      type: 'feedback_reply',
      title: 'Reply to your feedback',
      body: 'The school has replied to your Transport feedback.',
      relatedFeedback: feedbackDocs[1]._id,
      isRead: false,
      priority: 'high',
    },
    {
      recipient: teacher._id,
      type: 'feedback_status',
      title: 'Feedback marked resolved',
      body: 'A learning-support item for your class was resolved.',
      relatedFeedback: feedbackDocs[2]._id,
      isRead: true,
      priority: 'low',
    },
  ]);

  console.log('Seed complete.');
  console.log('--- Dev login credentials ---');
  console.log('  admin / admin  (admin portal)');
  console.log('  teacher@parentvoice.local / Password1!');
  console.log('  parent.a@parentvoice.local / Password1!');
  console.log('  parent.b@parentvoice.local / Password1!');
  console.log(`  Students (${students.length}): ${students.map((s) => s.fullName).join(', ')}`);
  console.log(`  Feedback documents: ${feedbackDocs.length}`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
