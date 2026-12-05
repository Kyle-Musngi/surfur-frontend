import { getActiveSidebarRoute } from '../../utils/sidebarRoute';
import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Building2,
  PawPrint,
  FileCheck2,
  History,
  MessageCircle,
  MessageSquare,
  BarChart3,
  AlertTriangle,
  UserCog,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { messagingApi, userMessagingApi } from '../../api/messaging';
import { ErrorBoundary } from '../../components/ErrorBoundary/ErrorBoundary';
import './ShelterLayout.css';

const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [{ to: '/shelter/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Shelter Management',
    items: [
      { to: '/shelter/my-shelter', label: 'My Shelter', icon: Building2 },
      { to: '/shelter/animals', label: 'Animals Listings', icon: PawPrint },
      { to: '/shelter/adoptions', label: 'Adoption Applications', icon: FileCheck2 },
      { to: '/shelter/history', label: 'Adoption History', icon: History },
      { to: '/shelter/notifications', label: 'Notifications', icon: AlertTriangle },
      { to: '/shelter/complaints', label: 'My Reports & Notices', icon: AlertTriangle },
      { to: '/shelter/user-messages', label: 'User Messages', icon: MessageSquare, unreadKey: 'user' as const },
      { to: '/shelter/contact-admin', label: 'Contact Administrator', icon: MessageCircle, unreadKey: 'admin' as const },
      { to: '/shelter/stray-reports', label: 'Assigned Stray Reports', icon: AlertTriangle },
      { to: '/shelter/statistics', label: 'Shelter Statistics', icon: BarChart3 },
    ],
  },
  {
    title: 'Configuration',
    items: [{ to: '/shelter/account', label: 'Account Settings', icon: UserCog }],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/shelter/dashboard': 'Shelter Dashboard',
  '/shelter/my-shelter': 'My Shelter (Read-Only)',
  '/shelter/animals': 'Animals Listings (Read-Only)',
  '/shelter/adoptions': 'Adoption Applications',
  '/shelter/history': 'Adoption History',
  '/shelter/user-messages': 'User Messages',
  '/shelter/contact-admin': 'Contact Administrator',
  '/shelter/stray-reports': 'Assigned Stray Reports',
  '/shelter/statistics': 'Shelter Statistics',
  '/shelter/account': 'Account Settings',
};

export function ShelterLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const activeRoute = getActiveSidebarRoute(location.pathname, NAV_SECTIONS.flatMap(section => section.items.map(item => item.to)));

  const { data: unreadData } = useQuery({
    queryKey: ['messaging-unread-count'],
    queryFn: () => messagingApi.getUnreadCount(),
    refetchInterval: () => (document.hidden ? false : 15000),
    enabled: !!user,
  });
  const unreadCount = unreadData?.unread_count || 0;

  const { data: userUnreadData } = useQuery({
    queryKey: ['user-messaging-unread-count'],
    queryFn: () => userMessagingApi.getUnreadCount(),
    refetchInterval: () => (document.hidden ? false : 15000),
    enabled: !!user,
  });
  const userUnreadCount = userUnreadData?.unread_count || 0;

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Shelter Management';

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="dashboard-shell">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`dashboard-sidebar ${collapsed ? 'dashboard-sidebar--collapsed' : ''} ${
          mobileOpen ? 'dashboard-sidebar--mobile-open' : ''
        }`}
        aria-label="Shelter Admin Navigation"
      >
        <div className="dashboard-sidebar__brand">
          <div className="dashboard-sidebar__logo">
            <img
              src="/images/surfur-logo.jpg"
              alt="SurFur"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/images/sulfor-logo.jpeg';
              }}
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-black tracking-tight text-[#F4435A] dark:text-[#F48FB1]">
                  SurFur <span className="text-[10px] font-bold uppercase text-[#786875] dark:text-[#C9B8C7]">Shelter</span>
                </div>
                <p className="text-[10px] text-[#786875] dark:text-[#C9B8C7] truncate">
                  {user?.assigned_shelter?.name || 'Shelter Workspace'}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[#786875] hover:bg-[#FFEBF1] dark:hover:bg-[#382338] cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#786875] hover:bg-[#FFEBF1] dark:hover:bg-[#382338] cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="dashboard-sidebar__nav">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              {!collapsed && <div className="dashboard-sidebar__section-title">{section.title}</div>}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      aria-current={activeRoute === item.to ? 'page' : undefined}
                      className={
                        `dashboard-sidebar__link ${activeRoute === item.to ? 'dashboard-sidebar__link--active' : ''}`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                      {!collapsed && (item as any).unreadKey === 'admin' && unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FF81AB] text-white">
                          {unreadCount}
                        </span>
                      )}
                      {!collapsed && (item as any).unreadKey === 'user' && userUnreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F4435A] text-white">
                          {userUnreadCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="mt-auto pt-3 border-t border-[var(--border-color)] w-full flex justify-center">
            <button
              type="button"
              onClick={handleLogout}
              title={collapsed ? 'Logout' : undefined}
              className="dashboard-sidebar__link w-full text-[#F4435A] hover:bg-rose-50 dark:hover:bg-[#382338] cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </nav>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-header">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-color)] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Building2 className="h-3 w-3 text-[#F4435A]" />
                <span className="truncate">{user?.assigned_shelter?.name || 'Shelter Administrator'}</span>
              </div>
              <h1 className="text-base sm:text-lg font-black truncate">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-[var(--border-color)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              aria-label="Toggle theme"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#F48FB1]" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-color)] text-xs">
              <span className="font-bold truncate max-w-[140px]">{user?.full_name}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#F4435A] border border-[var(--border-color)] hover:bg-rose-50 dark:hover:bg-[#382338] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

