import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../application/context/AuthContext.jsx';
import LoadingState from './LoadingState.jsx';

export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingState label="Checking your session…" />;

  if (!user) return <Navigate to="/" replace state={{ from: location.pathname }} />;

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="p-6">
        <div className="pv-card max-w-md">
          <h1 className="text-lg font-bold text-navy-900">Access denied</h1>
          <p className="mt-2 text-sm text-navy-500">
            Your role does not have permission to view this page.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
