'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SessionContext } from '@/lib/auth';
import { ThemeToggle } from './theme-toggle';

type NavDestination = {
  href: string;
  label: string;
  group: 'Operasional' | 'Kelola';
  icon: ReactNode;
};

const NAV_ITEMS: NavDestination[] = [
  {
    href: '/pos',
    label: 'Kasir',
    group: 'Operasional',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M2 20h20M7 16v4m10-4v4" />
      </svg>
    ),
  },
  {
    href: '/kitchen',
    label: 'Dapur (KDS)',
    group: 'Operasional',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 17h16M6 17a6 6 0 0 1 12 0M12 7v4m-2-4h4" />
      </svg>
    ),
  },
  {
    href: '/menu',
    label: 'Menu',
    group: 'Kelola',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h10" />
      </svg>
    ),
  },
  {
    href: '/transactions',
    label: 'Transaksi & Shift',
    group: 'Kelola',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9 8h6M9 12h6" />
      </svg>
    ),
  },
  {
    href: '/settings',
    label: 'Pengaturan',
    group: 'Kelola',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </svg>
    ),
  },
];

export function AppShell({
  session,
  children,
}: {
  session: SessionContext;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        mobileTriggerRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.replace('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const groups: Array<'Operasional' | 'Kelola'> = ['Operasional', 'Kelola'];

  function renderNavList(isCompact: boolean) {
    return (
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-2 py-4">
        {groups.map((groupName) => (
          <div key={groupName} className="flex flex-col gap-1">
            {!isCompact ? (
              <p className="px-3 pb-1 text-xs font-semibold text-[var(--muted)]">{groupName}</p>
            ) : null}
            {NAV_ITEMS.filter((item) => item.group === groupName).map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isCompact ? item.label : undefined}
                  aria-label={isCompact ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[48px] items-center gap-3 rounded-[8px] px-3 text-sm transition-colors duration-100 ${
                    isCompact ? 'justify-center px-2' : ''
                  } ${
                    active
                      ? 'bg-[var(--brand)] font-semibold text-[var(--brand-ink)]'
                      : 'font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!isCompact ? <span className="truncate">{item.label}</span> : null}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] lg:flex-row">
      {/* Desktop & tablet landscape navigation rail */}
      <aside
        aria-label="Navigasi utama"
        className={`hidden shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] lg:flex ${
          collapsed ? 'w-[76px]' : 'w-[244px]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-3">
          {!collapsed ? (
            <div className="min-w-0">
              <Link href="/pos" className="block truncate text-lg font-bold tracking-tight text-[var(--ink)]">
                SajiKas
              </Link>
              <p className="truncate text-xs text-[var(--muted)]">{session.outlet.name}</p>
            </div>
          ) : (
            <Link
              href="/pos"
              aria-label="SajiKas"
              className="mx-auto text-base font-bold text-[var(--ink)]"
            >
              SK
            </Link>
          )}
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Perluas bilah navigasi' : 'Ringkas bilah navigasi'}
            onClick={() => setCollapsed((prev) => !prev)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {collapsed ? <path d="m9 18 6-6-6-6" /> : <path d="m15 18-6-6 6-6" />}
            </svg>
          </button>
        </div>

        <nav aria-label="Menu aplikasi">{renderNavList(collapsed)}</nav>

        <div className="flex flex-col gap-2 border-t border-[var(--border)] p-3">
          <ThemeToggle compact={collapsed} />
          {!collapsed ? (
            <div className="rounded-[8px] bg-[var(--surface-muted)] px-3 py-2 text-xs">
              <p className="truncate font-semibold text-[var(--ink)]">{session.user.name}</p>
              <p className="text-[var(--muted)]">
                {session.user.role} · Paket {session.tenant.plan}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            aria-label="Keluar dari akun"
            className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] disabled:opacity-60"
          >
            {collapsed ? 'Out' : loggingOut ? 'Keluar...' : 'Keluar'}
          </button>
        </div>
      </aside>

      {/* Mobile & tablet portrait compact top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 lg:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <button
            ref={mobileTriggerRef}
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span>Menu</span>
          </button>
          <div className="min-w-0">
            <Link href="/pos" className="block truncate text-base font-bold text-[var(--ink)]">
              SajiKas
            </Link>
            <p className="truncate text-xs text-[var(--muted)]">{session.outlet.name}</p>
          </div>
        </div>
        <ThemeToggle compact />
      </header>

      {/* Mobile navigation sheet */}
      {mobileOpen ? (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi SajiKas"
          className="fixed inset-0 z-50 flex bg-black/50 lg:hidden"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileOpen(false);
              mobileTriggerRef.current?.focus();
            }
          }}
        >
          <div className="flex h-full w-72 max-w-[85vw] flex-col bg-[var(--surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <div>
                <p className="text-base font-bold text-[var(--ink)]">SajiKas</p>
                <p className="text-xs text-[var(--muted)]">
                  {session.user.name} ({session.user.role})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  mobileTriggerRef.current?.focus();
                }}
                aria-label="Tutup menu navigasi"
                className="min-h-[44px] rounded-[8px] border border-[var(--border)] px-3 text-sm font-semibold text-[var(--ink)]"
              >
                Tutup
              </button>
            </div>
            <nav aria-label="Menu aplikasi seluler" className="flex-1 overflow-y-auto">
              {renderNavList(false)}
            </nav>
            <div className="border-t border-[var(--border)] p-3">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-sm font-semibold text-[var(--ink)]"
              >
                {loggingOut ? 'Keluar...' : 'Keluar'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
