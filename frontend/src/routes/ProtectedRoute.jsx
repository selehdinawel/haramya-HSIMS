import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';

export function ProtectedRoute({ permission, anyOfPermissions, children }) {
  const { isAuthenticated, isDeactivated, authLoading, can } = useAuth();
  const { t } = useLanguage();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  if (isDeactivated) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-800 dark:bg-rose-950/50">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
        <h2 className="mt-3 text-lg font-semibold text-rose-900 dark:text-rose-200">
          {t('access.deactivatedTitle')}
        </h2>
        <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">
          {t('access.deactivatedDesc')}
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const allowed = permission
    ? can(permission)
    : Array.isArray(anyOfPermissions)
      ? anyOfPermissions.some((p) => can(p))
      : true;

  if (!allowed) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center dark:border-amber-800 dark:bg-amber-950/40">
        <ShieldAlert className="mx-auto h-12 w-12 text-amber-600 dark:text-amber-400" />
        <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
          {t('access.restrictedTitle')}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {t('access.restrictedDesc')}
        </p>
      </div>
    );
  }

  return children;
}