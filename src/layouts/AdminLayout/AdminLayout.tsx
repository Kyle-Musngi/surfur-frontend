import { complaintApi } from '../../api/complaints';
import { getActiveSidebarRoute } from '../../utils/sidebarRoute';
import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Building2,
  PlusSquare,
  Users,
  AlertTriangle,
  PawPrint,
  FileCheck2,
  MessageSquare,
  BarChart3,
  ScrollText,
  Settings,
  UserCog,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { messagingApi } from '../../api/messaging';
import { ErrorBoundary } from '../../components/ErrorBoundary/ErrorBoundary';
import './AdminLayout.css';

const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Management',
    items: [
      { to: '/admin/shelters', label: 'Shelter Management', icon: Building2 },
      { to: '/admin/shelters/register', label: 'Register Shelter', icon: PlusSquare },
      { to: '/admin/animals', label: 'Animals Management', icon: PawPrint },
      { to: '/admin/animals/add', label: 'Add Animal', icon: PlusSquare },
      { to: '/admin/users', label: 'User Management', icon: Users },
      { to: '/admin/stray-reports', label: 'Stray Reports', icon: AlertTriangle },
    ],
  },
  {
    title: 'Monitoring & Reports',
    items: [
      { to: '/admin/adoptions', label: 'Adoption Monitoring', icon: FileCheck2 },
      { to: '/admin/messages', label: 'Shelter Messages', icon: MessageSquare, hasUnread: true },
      { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/admin/shelter-reports', label: 'Shelter Reports', icon: AlertTriangle },
      { to: '/admin/user-reports', label: 'User Reports', icon: Users },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
    ],
  },
  {
    title: 'Configuration',
    items: [
      { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
      { to: '/admin/account', label: 'Account Settings', icon: UserCog },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/admin/dashboard': 'Platform Overview',
  '/admin/shelters': 'Shelter Management',
  '/admin/shelters/register': 'Register New Shelter',
  '/admin/users': 'User Management',
  '/admin/stray-reports': 'Stray Report Management',
  '/admin/animals': 'Animals Management',
  '/admin/animals/add': 'Add Animal',
  '/admin/adoptions': 'Adoption Monitoring (Read-Only)',
  '/admin/messages': 'Shelter Messages',
  '/admin/reports': 'Reports & Analytics',
  '/admin/audit-logs': 'Administrative Audit Logs',
  '/admin/settings': 'Platform Settings',
  '/admin/account': 'Account Settings',
};

export function AdminLayout() {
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
  const {data: complaintCounts} = useQuery({queryKey: ['complaint-stats','shelter'], queryFn: () => complaintApi.stats('shelter'), enabled: !!user, refetchInterval: 15000});
  const {data: userComplaintCounts} = useQuery({queryKey: ['complaint-stats','user'], queryFn: () => complaintApi.stats('user'), enabled: !!user, refetchInterval: 15000});
  const unreadCount = unreadData?.unread_count || 0;

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Platform Administration';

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
        aria-label="Platform Admin Navigation"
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
                  SurFur <span className="text-[10px] font-bold uppercase text-[#786875] dark:text-[#C9B8C7]">Admin</span>
                </div>
                <p className="text-[10px] text-[#786875] dark:text-[#C9B8C7] truncate">Platform Control</p>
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
                      {!collapsed && <span className="truncate flex-1">{item.label}{item.to === '/admin/shelter-reports' && complaintCounts && ` (${complaintCounts.submitted + complaintCounts.pending_review} pending)`}{item.to === '/admin/user-reports' && userComplaintCounts && ` (${userComplaintCounts.submitted + userComplaintCounts.pending_review} pending)`}</span>}
                      {!collapsed && (item as any).hasUnread && unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FF81AB] text-white">
                          {unreadCount}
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
                <ShieldCheck className="h-3 w-3 text-[#F4435A]" />
                <span>Platform Admin</span>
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

