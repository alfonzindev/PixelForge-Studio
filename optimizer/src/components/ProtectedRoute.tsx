import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../app/AppContext';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useApp();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
