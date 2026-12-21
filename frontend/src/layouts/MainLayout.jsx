import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BedDouble,
  ClipboardList,
  FlaskConical,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { PreferencesControls } from '../components/PreferencesControls';
import { NotificationBell } from '../components/NotificationBell';
import { ROLE_META } from '../utils/constants';

export function MainLayout() {
  const { user, can, logout, isSupabaseMode, store } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard, visible: true },
    { to: '/patients', label: t('nav.patients'), icon: Users, visible: can('VIEW_PATIENTS') },
    { to: '/visits', label: t('nav.visits'), icon: ClipboardList, visible: can('VIEW_VISITS') },
    { to: '/triage', label: t('nav.triage'), icon: Activity, visible: can('VIEW_TRIAGE') },
    { to: '/consultations', label: t('nav.consultations'), icon: Stethoscope, visible: can('VIEW_CONSULTATIONS') },
    { to: '/laboratory', label: t('nav.laboratory'), icon: FlaskConical, visible: can('VIEW_LAB') },
    { to: '/ultrasound', label: t('nav.ultrasound'), icon: ScanLine, visible: can('VIEW_ULTRASOUND') },
    { to: '/pharmacy', label: t('nav.pharmacy'), icon: Pill, visible: can('VIEW_PHARMACY') },
    { to: '/inpatient', label: t('nav.inpatient'), icon: BedDouble, visible: can('VIEW_INPATIENT') },
    {
      to: '/counseling',
      label: t('nav.counseling'),
      icon: HeartHandshake,
      visible: can('VIEW_GENERAL_COUNSELING') || can('VIEW_HIV_COUNSELING'),
    },
    { to: '/reports', label: t('nav.reports'), icon: BarChart3, visible: can('VIEW_REPORTS') },
    {
      to: '/admin',
      label: t('nav.admin'),
      icon: ShieldCheck,
      visible: can('MANAGE_USERS') || can('VIEW_AUDIT_LOGS'),
    },
  ].filter((item) => item.visible);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 dark:border-slate-800 dark:bg-slate-900 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white font-bold shadow-xs">
              HU
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{t('brand.title')}</p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{t('brand.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-slate-500 lg:hidden dark:text-slate-400"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{user?.full_name}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user?.department || user?.email}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {(user?.roles || []).map((r) => (
                <span
                  key={r}
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                    ROLE_META[r]?.badgeClass || 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {ROLE_META[r]?.label || r}
                </span>
              ))}
            </div>
          </div>

          {!isSupabaseMode && (
            <button
              type="button"
              onClick={() => store.resetDemoData()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('nav.resetDemo')}
            </button>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t('nav.signOut')}
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur-xs lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 hidden md:inline dark:text-slate-400">
              {t('brand.headerTagline')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <NotificationBell />
            <PreferencesControls />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}