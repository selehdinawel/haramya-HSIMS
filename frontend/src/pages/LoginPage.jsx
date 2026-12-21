
import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import {
  Lock,
  LogIn,
  X,
  ArrowRight,
  Stethoscope,
  ClipboardList,
  Activity,
  FlaskConical,
  Pill,
  HeartPulse,
  ShieldCheckIcon,
  Users,
  Building2,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { useTheme } from '../hooks/useTheme';
import { PreferencesControls } from '../components/PreferencesControls';
import { ROLE_META } from '../utils/constants';

import exteriorImage from '../assets/haramaya-exterior.jpg';
import interiorImage from '../assets/haramaya-interior.jpg';

// Icons for Staff Roles
const roleIcons = [
  Stethoscope,
  ClipboardList,
  Activity,
  FlaskConical,
  Pill,
  HeartPulse,
  ShieldCheckIcon,
  Users,
];

export function LoginPage() {
  const { isAuthenticated, loginWithEmail } = useAuth();
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  // Login Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  // Staff Roles
  const roles = Object.entries(ROLE_META);

  // Close Login Modal
  const closeLogin = () => {
    if (loading) return;

    setShowLogin(false);
    setError('');
  };

  // Close Modal with Escape Key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape' && !loading) {
        setShowLogin(false);
        setError('');
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [loading]);

  // Redirect authenticated users
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Login Function
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      await loginWithEmail(email.trim(), password);
      navigate('/');
    } catch (err) {
      setError(err.message || t('login.signInFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className={`relative min-h-screen overflow-hidden transition-colors duration-300 ${
        isDark
          ? 'bg-slate-950 text-white'
          : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${exteriorImage})`,
        }}
      />

      {/* Theme-Based Background Overlay */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'linear-gradient(90deg, rgba(15,23,42,0.78), rgba(15,23,42,0.48))'
            : 'linear-gradient(90deg, rgba(248,250,252,0.62), rgba(248,250,252,0.42))',
        }}
      />

      {/* Main Page Content */}
      <div className="relative z-10 flex min-h-screen flex-col">

        {/* Navigation Bar */}
        <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-0">
          <nav
            className={`mx-auto flex w-full max-w-none items-center justify-between gap-3 rounded-b-2xl border px-4 py-3 shadow-xl backdrop-blur-xl transition-colors duration-300 sm:px-6 lg:px-10 ${
              isDark
                ? 'border-white/10 bg-slate-900/95'
                : 'border-slate-200 bg-white/95'
            }`}
          >
            {/* Logo and Brand */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-lg font-extrabold text-white shadow-lg">
                HU
              </div>

              <div className="min-w-0">
                <h1
                  className={`truncate text-base font-bold sm:text-lg ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  Haramaya HSIMS
                </h1>

                <p
                  className={`hidden text-xs sm:block ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {t('login.headerTagline')}
                </p>
              </div>
            </div>

            {/* Navigation Actions */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <PreferencesControls />

              <button
                type="button"
                onClick={() => setShowLogin(true)}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-700 sm:px-5"
              >
                <LogIn size={17} />
                <span>{t('login.signInBtn')}</span>
              </button>
            </div>
          </nav>
        </header>

        {/* Hero Section */}
        <section className="mx-auto w-full max-w-7xl flex-1 px-5 pt-36 pb-12 sm:pt-40 sm:pb-16">

          {/* Hero Content */}
          <div className="max-w-3xl">

            {/* Institution Label */}
            <div
              className={`mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs backdrop-blur-md sm:text-sm ${
                isDark
                  ? 'border-white/15 bg-white/10 text-slate-200'
                  : 'border-slate-300 bg-white/75 text-slate-700 shadow-sm'
              }`}
            >
              <Building2
                size={16}
                className="text-emerald-500"
              />

              {t('login.institution')}
            </div>

            {/* Main Heading */}
            <h2
              className={`text-3xl font-extrabold leading-tight sm:text-5xl lg:text-6xl ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {t('login.heroTitle1')}

              <span className="block text-emerald-500">
                {t('login.heroTitle2')}
              </span>

              <span className="mt-2 block text-2xl sm:text-3xl">
                (HU-HIMS)
              </span>
            </h2>

            {/* Description */}
            <p
              className={`mt-6 max-w-2xl text-sm leading-7 sm:text-base ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {t('login.heroDescription')}
            </p>

            {/* Hero Button */}
            <div className="mt-8">
              <button
                type="button"
                onClick={() => setShowLogin(true)}
                className="inline-flex items-center gap-3 rounded-xl bg-emerald-600 px-6 py-3.5 font-semibold text-white shadow-lg transition hover:bg-emerald-700 hover:shadow-emerald-900/40"
              >
                <Lock size={18} />
                {t('login.staffLogin')}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>

          {/* Staff Role Cards */}
          <div className="mt-16">
            <div className="mb-7">
              <h3
                className={`text-2xl font-bold sm:text-3xl ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {t('login.servicesTitle')}
              </h3>

              <p
                className={`mt-2 text-sm ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {t('login.servicesDescription')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {roles.map(([role, meta], index) => {
                const Icon = roleIcons[index % roleIcons.length];

                return (
                  <div
                    key={role}
                    className={`group rounded-2xl border p-5 shadow-xl backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-emerald-500/60 ${
                      isDark
                        ? 'border-white/10 bg-slate-900/85 hover:bg-slate-800/95'
                        : 'border-slate-200 bg-white/90 hover:bg-white'
                    }`}
                  >
                    {/* Role Icon */}
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                      <Icon size={24} />
                    </div>

                    {/* Role Name */}
                    <h4
                      className={`text-base font-bold ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {meta?.label || role}
                    </h4>

                    {/* Role Description */}
                    <p
                      className={`mt-2 text-xs leading-5 ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {t('login.roleDescription')}
                    </p>

                    {/* Card Footer */}
                    <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-emerald-500">
                      <ShieldCheckIcon size={15} />
                      {t('login.authorizedStaff')}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer
          className={`border-t px-4 py-5 text-center backdrop-blur-md transition-colors duration-300 ${
            isDark
              ? 'border-white/10 bg-slate-950/85'
              : 'border-slate-200 bg-white/85'
          }`}
        >
          <p
            className={`text-xs ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <Lock
              size={13}
              className="mr-1 inline text-emerald-500"
            />

            {t('login.footerSecurity')}

            <span className="mx-2">•</span>

            {t('login.footerStatus')}
          </p>

          <p
            className={`mt-2 text-xs ${
              isDark ? 'text-slate-500' : 'text-slate-500'
            }`}
          >
            {t('login.footerCopyright')}
          </p>
        </footer>
      </div>

      {/* Login Modal */}
      {showLogin && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 backdrop-blur-md ${
            isDark ? 'bg-slate-950/80' : 'bg-slate-900/40'
          }`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeLogin();
            }
          }}
        >
          {/* Modal Container */}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-heading"
            className={`relative my-auto w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl transition-colors duration-300 ${
              isDark
                ? 'border-emerald-500/40 bg-slate-900'
                : 'border-emerald-200 bg-white'
            }`}
            style={{
              backgroundImage: `
                linear-gradient(
                  ${
                    isDark
                      ? 'rgba(15,23,42,0.94), rgba(15,23,42,0.97)'
                      : 'rgba(255,255,255,0.95), rgba(255,255,255,0.98)'
                  }
                ),
                url(${interiorImage})
              `,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="p-6 sm:p-8">

              {/* Modal Header */}
              <div className="mb-7 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-lg font-bold text-white">
                    HU
                  </div>

                  <div>
                    <h2
                      id="login-heading"
                      className={`text-xl font-bold ${
                        isDark ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {t('login.title')}
                    </h2>

                    <p
                      className={`mt-1 text-xs ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {t('login.institution')}
                    </p>
                  </div>
                </div>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={closeLogin}
                  disabled={loading}
                  aria-label={t('login.closeLogin')}
                  className={`rounded-lg p-2 transition disabled:opacity-50 ${
                    isDark
                      ? 'text-slate-400 hover:bg-white/10 hover:text-white'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
                  {error}
                </div>
              )}

              {/* Login Form */}
              <form
                onSubmit={handleSubmit}
                className="space-y-5"
              >
                {/* Email */}
                <div>
                  <label
                    htmlFor="login-email"
                    className={`mb-2 block text-sm font-medium ${
                      isDark ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {t('login.emailLabel')}
                  </label>

                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('login.emailPlaceholder')}
                    className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition placeholder:text-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 ${
                      isDark
                        ? 'border-slate-700 bg-slate-800/90 text-white'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  />
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="login-password"
                    className={`mb-2 block text-sm font-medium ${
                      isDark ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {t('login.passwordLabel')}
                  </label>

                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition placeholder:text-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 ${
                      isDark
                        ? 'border-slate-700 bg-slate-800/90 text-white'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  />
                </div>

                {/* Forgot Password Link */}
                <div className="flex justify-end -mt-2">
                  <Link
                    to="/forgot-password"
                    onClick={() => {
                      setShowLogin(false);
                      setError('');
                    }}
                    className={`text-sm font-semibold transition hover:underline ${
                      isDark
                        ? 'text-emerald-400 hover:text-emerald-300'
                        : 'text-emerald-700 hover:text-emerald-800'
                    }`}
                  >
                    Forgot Password?
                  </Link>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Lock size={17} />

                  {loading
                    ? t('login.signingIn')
                    : t('login.signInBtn')}
                </button>
              </form>

              {/* Modal Footer */}
              <div
                className={`mt-7 border-t pt-5 text-center ${
                  isDark ? 'border-white/10' : 'border-slate-200'
                }`}
              >
                <p
                  className={`text-xs ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {t('login.secureAuthentication')}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  HU-HIMS © 2026
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
