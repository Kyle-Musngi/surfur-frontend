import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../../contexts/AuthContext';
import type { UserRole } from '../../types';
import { Spinner } from '../Spinner/Spinner';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surfur-app">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    const message =
      location.pathname === '/report'
        ? 'Please log in or create an account to submit a stray animal report and receive rescue progress updates.'
        : undefined;
    return <Navigate to="/login" state={{ from: location.pathname, message }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}

