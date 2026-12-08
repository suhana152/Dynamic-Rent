import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../common/EmptyState';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container section text-center">
        <p className="muted">Checking your session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="container section">
        <EmptyState
          title="Admin access required"
          description="This dashboard is restricted to administrator accounts."
          actionLabel="Back to home"
          actionTo="/"
        />
      </div>
    );
  }

  return children;
}
