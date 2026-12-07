import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAdmin } from '../app/AdminContext';

export function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const { admin } = useAdmin();
  if (!admin) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
