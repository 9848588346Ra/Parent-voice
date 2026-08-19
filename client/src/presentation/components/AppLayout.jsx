import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquarePlus,
  MessagesSquare,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAuth } from '../../application/context/AuthContext.jsx';
import NotificationBell from './NotificationBell.jsx';

const PARENT_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/feedback', label: 'Give feedback', icon: MessageSquarePlus },
  { to: '/progress', label: 'Student progress', icon: TrendingUp },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/my-feedback', label: 'My feedback', icon: MessagesSquare },
  { to: '/alerts', label: 'Alerts', icon: Bell },
];

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1">
      {PARENT_NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-lg border-l-2 px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'border-navy-800 bg-navy-50 text-navy-900'
                : 'border-transparent text-navy-500 hover:bg-cream hover:text-navy-800'
            }`
          }
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-cream md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="hidden border-r border-cream-200 bg-white p-4 md:flex md:flex-col">
        <Link to="/dashboard" className="mb-6 flex items-center gap-2.5 px-1">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-800 text-white">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-bold text-navy-900">ParentVoice</span>
            <span className="block text-[11px] text-navy-400">
              Digital Parent Feedback System
            </span>
          </span>
        </Link>

        {nav}

        <button type="button" onClick={handleLogout} className="pv-btn-secondary mt-4">
          <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
        </button>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-cream-200 bg-white px-3 py-3 sm:gap-3 sm:px-4">
          <button
            type="button"
            className="rounded-lg p-2 text-navy-800 md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <p className="hidden min-w-0 truncate text-sm text-navy-400 md:block">
            Academic session {user?.academicSession || '2082 B.S. (2025-26)'}
          </p>

          <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-2.5">
            <NotificationBell alertsPath="/alerts" />
            <span className="hidden text-right sm:block">
              <span className="block max-w-[10rem] truncate text-sm font-semibold text-navy-900">
                {user?.name}
              </span>
              <span className="block text-[11px] capitalize text-navy-400">{user?.role}</span>
            </span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-800 text-xs font-bold text-white">
              {initials(user?.name)}
            </span>
          </div>
        </header>

        {mobileOpen ? (
          <div className="border-b border-cream-200 bg-white p-3 md:hidden">
            {nav}
            <button type="button" onClick={handleLogout} className="pv-btn-secondary mt-3 w-full">
              <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
            </button>
          </div>
        ) : null}

        <main className="min-w-0 flex-1 p-3 sm:p-6">
          <Outlet />
        </main>

        <footer className="border-t border-cream-200 px-4 py-4 text-xs text-navy-400 sm:px-6">
          Shree Himalaya Secondary School — Lazimpat, Kathmandu, Nepal
        </footer>
      </div>
    </div>
  );
}
