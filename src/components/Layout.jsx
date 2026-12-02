'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { useTheme } from '@/lib/useTheme';
import {
  MapPinIcon, Squares2X2Icon, UserCircleIcon, UsersIcon, ArrowRightStartOnRectangleIcon,
  MoonIcon, SunIcon, Bars3Icon, EllipsisVerticalIcon,
} from '@heroicons/react/24/outline';

const titles = { '/dashboard': 'Dashboard', '/profile': 'My profile', '/admin': 'Users' };

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '?';
}

export function ThemeToggle({ className = '' }) {
  const { theme, toggle } = useTheme();
  return (
    <button type="button" onClick={toggle} className={`btn btn-sm btn-outline-secondary d-inline-flex align-items-center ${className}`} aria-label="Toggle theme">
      {theme === 'dark' ? <SunIcon className="vt-i-sm" /> : <MoonIcon className="vt-i-sm" />}
    </button>
  );
}

export function Layout({ children }) {
  const { user, logout, isAdmin } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setMobileOpen(false);
    setAccountOpen(false);
  }
  useEffect(() => {
    if (!accountOpen) return;
    const close = (e) => { if (!accountRef.current?.contains(e.target)) setAccountOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setAccountOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [accountOpen]);

  if (!user) return null;

  const groups = [
    { label: 'Workspace', items: [
      { to: '/dashboard', label: 'Dashboard', icon: Squares2X2Icon },
      { to: '/profile', label: 'My profile', icon: UserCircleIcon },
    ] },
    ...(isAdmin ? [{ label: 'Manage', items: [{ to: '/admin', label: 'Users', icon: UsersIcon }] }] : []),
  ];
  const name = user.display_name || user.username;
  const compact = collapsed && !mobileOpen;

  return (
    <div className="d-flex vt-shell">
      {mobileOpen && <div className="vt-backdrop d-md-none" onClick={() => setMobileOpen(false)} />}

      <aside className={`vt-sidebar border-end d-flex flex-column ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Sidebar">
        <div className="p-2">
          <Link href="/dashboard" className="d-flex align-items-center gap-2 px-2 py-2 text-decoration-none text-body">
            <span className="vt-brand-mark"><MapPinIcon className="vt-i" /></span>
            {!compact && <span className="fw-semibold">was-at</span>}
          </Link>
        </div>

        <nav className="flex-grow-1 overflow-auto px-2 pt-2">
          {groups.map(group => (
            <div key={group.label} className="mb-3">
              {!compact && <div className="vt-group-label px-2 mb-1">{group.label}</div>}
              <ul className="nav flex-column gap-1">
                {group.items.map(item => (
                  <li className="nav-item" key={item.to}>
                    <Link href={item.to} title={item.label} aria-current={pathname === item.to ? 'page' : undefined} className={`nav-link d-flex align-items-center gap-2 ${pathname === item.to ? 'active' : ''}`}>
                      <item.icon className="vt-i" aria-hidden="true" />
                      {!compact && <span>{item.label}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-2 border-top position-relative" ref={accountRef}>
          <button
            type="button"
            className="btn w-100 d-flex align-items-center gap-2 text-start border-0 px-2"
            aria-label="Account menu"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen(o => !o)}
          >
            <span className="vt-avatar">{initials(name)}</span>
            {!compact && <>
              <span className="flex-grow-1 min-w-0 lh-sm">
                <span className="d-block fw-semibold small text-truncate">{name}</span>
                <span className="d-block text-body-secondary vt-xs text-truncate">@{user.username}</span>
              </span>
              <EllipsisVerticalIcon className="vt-i-sm text-body-secondary" />
            </>}
          </button>
          {accountOpen && (
            <ul className="dropdown-menu show shadow vt-account-menu">
              <li className="px-3 py-2 d-flex align-items-center gap-2">
                <span className="vt-avatar">{initials(name)}</span>
                <span className="lh-sm min-w-0">
                  <span className="d-block fw-semibold small text-truncate">{name}</span>
                  <span className="d-block text-body-secondary vt-xs">{user.is_admin ? 'Administrator' : 'Member'}</span>
                </span>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button type="button" className="dropdown-item d-flex align-items-center gap-2" onClick={() => router.push('/profile')}>
                  <UserCircleIcon className="vt-i-sm" />Profile
                </button>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button type="button" className="dropdown-item d-flex align-items-center gap-2 text-danger" onClick={logout}>
                  <ArrowRightStartOnRectangleIcon className="vt-i-sm" />Sign out
                </button>
              </li>
            </ul>
          )}
        </div>
      </aside>

      <div className="flex-grow-1 min-w-0 d-flex flex-column">
        <header className="vt-topbar d-flex align-items-center gap-2 border-bottom px-3">
          <button
            type="button"
            className="btn btn-sm btn-light border d-inline-flex align-items-center"
            aria-label="Toggle sidebar"
            onClick={() => (window.matchMedia('(max-width: 767.98px)').matches ? setMobileOpen(o => !o) : setCollapsed(c => !c))}
          >
            <Bars3Icon className="vt-i-sm" />
          </button>
          <strong className="small">{titles[pathname] || 'was-at'}</strong>
          <span className="ms-auto d-flex align-items-center gap-2">
            {user.is_admin && <span className="badge rounded-pill text-bg-light border fw-medium">admin</span>}
            <ThemeToggle />
          </span>
        </header>

        <main className="flex-grow-1 p-3 p-md-4">
          {children}
        </main>
      </div>
    </div>
  );
}
