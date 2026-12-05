import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../../components/Navbar/Navbar';
import { Footer } from '../../components/Footer/Footer';
import { ErrorBoundary } from '../../components/ErrorBoundary/ErrorBoundary';
import { Spinner } from '../../components/Spinner/Spinner';
import { useAuth, getRoleHomePath } from '../../contexts/AuthContext';
import './PublicLayout.css';

export function PublicLayout() {
  const location = useLocation();
  const { user, isLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/jpeg';
    link.href = '/surfur-logo.jpeg';
    if (location.pathname === '/messages') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  if (isLoading) {
    return (
      <div className="public-layout__loading">
        <Spinner size="lg" />
      </div>
    );
  }

  // Mandatory public route restriction: Platform Admins and Shelter Admins cannot access public pages while authenticated
  if (isAuthenticated && (user?.role === 'platform_admin' || user?.role === 'shelter_admin')) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return (
    <div className="public-layout">
      <Navbar />
      <main className="public-layout__main">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

