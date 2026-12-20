import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../contexts/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

export function StaffRoute({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <StaffGuard>{children}</StaffGuard>
    </ProtectedRoute>
  );
}

function StaffGuard({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user?.isAdmin && !user?.isStaff) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}
