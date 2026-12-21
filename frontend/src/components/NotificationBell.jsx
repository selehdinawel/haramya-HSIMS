import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { ROLES } from '../utils/constants';

const NOTIF_COPY = {
  en: {
    title: 'Notifications',
    markAllRead: 'Mark all read',
    empty: 'No notifications yet.',
    loading: 'Loading...',
  },
  am: {
    title: 'ማሳወቂያዎች',
    markAllRead: 'ሁሉንም እንደተነበበ ምልክት አድርግ',
    empty: 'እስካሁን ምንም ማሳወቂያ የለም።',
    loading: 'በመጫን ላይ...',
  },
  om: {
    title: 'Beeksisa',
    markAllRead: 'Hunda akka dubbifameetti mallatteessi',
    empty: 'Ammaaf beeksisni hin jiru.',
    loading: 'Fe’aa jira...',
  },
};

const TYPE_ALLOWED_ROLES = {
  PATIENT: [ROLES.ADMINISTRATOR, ROLES.MANAGER],
  NEW_PATIENT: [ROLES.ADMINISTRATOR, ROLES.MANAGER],
  PATIENT_REGISTERED: [ROLES.ADMINISTRATOR, ROLES.MANAGER],
  LAB_ORDER: [ROLES.LAB_TECH],
  ULTRASOUND_ORDER: [ROLES.ULTRASOUND_STAFF],
  PRESCRIPTION: [ROLES.PHARMACIST],
  ADMISSION: [ROLES.NURSE],
};

export function NotificationBell() {
  const { user, isSupabaseMode } = useAuth();
  const { language = 'am' } = useLanguage();
  const copy = NOTIF_COPY[language] || NOTIF_COPY.am;

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  const userRoles = useMemo(
    () => (user?.roles || []).map((r) => String(r).toUpperCase()),
    [user?.roles]
  );

  const isForCurrentUser = useCallback(
    (notif) => {
      if (!notif || userRoles.length === 0) return false;

      const type = String(notif.type || '').toUpperCase();
      const target = String(notif.target_role || '').toUpperCase();

      // Strictly route by type first (handles legacy rows like type='PATIENT' & target_role='ALL')
      if (type && TYPE_ALLOWED_ROLES[type]) {
        return TYPE_ALLOWED_ROLES[type].some((role) => userRoles.includes(role));
      }

      if (target && target !== 'ALL') {
        const targets = target
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        return targets.some((t) => userRoles.includes(t));
      }

      return false;
    },
    [userRoles]
  );

  const unreadCount = items.filter((n) => !n.is_read).length;

  const loadNotifications = useCallback(async () => {
    if (!isSupabaseMode || !isSupabaseConfigured || !supabase || !user) {
      setItems([]);
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40);

      if (!error && data) {
        setItems(data.filter(isForCurrentUser));
      }
    } finally {
      setLoading(false);
    }
  }, [isSupabaseMode, user, isForCurrentUser]);

  useEffect(() => {
    loadNotifications();

    if (!isSupabaseMode || !isSupabaseConfigured || !supabase || !user) return;

    const channel = supabase
      .channel(`staff-notifications-${user.user_id || 'anon'}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          const incoming = payload.new;
          if (!isForCurrentUser(incoming)) return;
          setItems((prev) => {
            if (prev.some((n) => n.notification_id === incoming.notification_id)) {
              return prev;
            }
            return [incoming, ...prev].slice(0, 40);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadNotifications, isSupabaseMode, user, isForCurrentUser]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAsRead = async (id) => {
    if (!isSupabaseMode || !isSupabaseConfigured || !supabase) return;
    setItems((prev) =>
      prev.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n))
    );
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('notification_id', id);
  };

  const markAllRead = async () => {
    if (!isSupabaseMode || !isSupabaseConfigured || !supabase) return;
    const unreadIds = items.filter((n) => !n.is_read).map((n) => n.notification_id);
    if (unreadIds.length === 0) return;

    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('notification_id', unreadIds);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        aria-label={copy.title}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              {copy.title}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {copy.markAllRead}
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {loading && items.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">{copy.loading}</p>
            ) : items.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">{copy.empty}</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.notification_id}
                  type="button"
                  onClick={() => markAsRead(n.notification_id)}
                  className={`w-full px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                    n.is_read
                      ? 'bg-white dark:bg-slate-900'
                      : 'bg-sky-50/70 dark:bg-sky-950/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {n.title}
                    </span>
                    {!n.is_read && (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-600" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {n.message}
                  </p>
                  <span className="mt-1 block text-[10px] text-slate-400">
                    {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}