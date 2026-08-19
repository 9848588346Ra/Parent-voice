import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../application/context/AuthContext.jsx';
import LoadingState from '../presentation/components/LoadingState.jsx';
import ProtectedRoute from '../presentation/components/ProtectedRoute.jsx';
import AppLayout from '../presentation/components/AppLayout.jsx';
import StaffLayout from '../presentation/components/StaffLayout.jsx';
import LoginPage from '../presentation/pages/auth/LoginPage.jsx';
import SignupPage from '../presentation/pages/auth/SignupPage.jsx';
import ParentDashboard from '../presentation/pages/parent/ParentDashboard.jsx';
import GiveFeedbackPage from '../presentation/pages/parent/GiveFeedbackPage.jsx';
import StudentProgressPage from '../presentation/pages/parent/StudentProgressPage.jsx';
import MyFeedbackPage from '../presentation/pages/parent/MyFeedbackPage.jsx';
import MyFeedbackDetailPage from '../presentation/pages/parent/MyFeedbackDetailPage.jsx';
import StaffFeedbackListPage from '../presentation/pages/staff/StaffFeedbackListPage.jsx';
import StaffFeedbackDetailPage from '../presentation/pages/staff/StaffFeedbackDetailPage.jsx';
import TeacherStudentsPage from '../presentation/pages/teacher/TeacherStudentsPage.jsx';
import AdminOverviewPage from '../presentation/pages/admin/AdminOverviewPage.jsx';
import AdminUsersPage from '../presentation/pages/admin/AdminUsersPage.jsx';
import AdminTeachersPage from '../presentation/pages/admin/AdminTeachersPage.jsx';
import AdminStudentsPage from '../presentation/pages/admin/AdminStudentsPage.jsx';
import AdminAnalyticsPage from '../presentation/pages/admin/AdminAnalyticsPage.jsx';
import AdminAccountPage from '../presentation/pages/admin/AdminAccountPage.jsx';
import AdminAlertsPage from '../presentation/pages/admin/AdminAlertsPage.jsx';
import AlertsPage from '../presentation/pages/AlertsPage.jsx';
import ChatPage from '../presentation/pages/ChatPage.jsx';
import { homePathForRole } from '../domain/roles.js';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingState label="Starting ParentVoice…" />;

  return (
    <Routes>
      <Route
        path="/"
        element={user ? <Navigate to={homePathForRole(user.role)} replace /> : <LoginPage />}
      />
      <Route
        path="/signup"
        element={
          user ? <Navigate to={homePathForRole(user.role)} replace /> : <SignupPage />
        }
      />

      <Route
        element={
          <ProtectedRoute roles={['parent']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<ParentDashboard />} />
        <Route path="/feedback" element={<GiveFeedbackPage />} />
        <Route path="/progress" element={<StudentProgressPage />} />
        <Route
          path="/messages"
          element={
            <ChatPage
              title="Messages"
              subtitle="Chat with teachers about your child's learning and school matters."
            />
          }
        />
        <Route path="/my-feedback" element={<MyFeedbackPage />} />
        <Route path="/my-feedback/:id" element={<MyFeedbackDetailPage />} />
        <Route path="/alerts" element={<AlertsPage />} />
      </Route>

      <Route
        element={
          <ProtectedRoute roles={['teacher']}>
            <StaffLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path="/teacher/inbox"
          element={
            <StaffFeedbackListPage
              title="Teacher inbox"
              subtitle="Feedback about students in your assigned classes."
              detailBasePath="/teacher/inbox"
              emptyTitle="No class feedback yet"
              emptyDescription="Child-specific feedback for your students will appear here."
            />
          }
        />
        <Route
          path="/teacher/inbox/:id"
          element={
            <StaffFeedbackDetailPage listPath="/teacher/inbox" listLabel="Back to inbox" />
          }
        />
        <Route path="/teacher/students" element={<TeacherStudentsPage />} />
        <Route
          path="/teacher/messages"
          element={
            <ChatPage
              title="Messages"
              subtitle="Reply to parents linked to students in your classes."
            />
          }
        />
        <Route
          path="/teacher/alerts"
          element={
            <AlertsPage
              title="Alerts"
              subtitle="New feedback about students in your classes."
            />
          }
        />
      </Route>

      <Route
        element={
          <ProtectedRoute roles={['admin']}>
            <StaffLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<AdminOverviewPage />} />
        <Route
          path="/admin/feedback"
          element={
            <StaffFeedbackListPage
              title="Feedback inbox"
              subtitle="Triage, respond and resolve feedback submitted by parents."
              detailBasePath="/admin/feedback"
            />
          }
        />
        <Route
          path="/admin/feedback/:id"
          element={
            <StaffFeedbackDetailPage
              listPath="/admin/feedback"
              listLabel="Back to feedback inbox"
            />
          }
        />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/teachers" element={<AdminTeachersPage />} />
        <Route path="/admin/students" element={<AdminStudentsPage />} />
        <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
        <Route path="/admin/account" element={<AdminAccountPage />} />
        <Route path="/admin/alerts" element={<AdminAlertsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
