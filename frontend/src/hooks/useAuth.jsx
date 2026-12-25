import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { hsimsStore } from '../services/hsimsStore';
import {
  isSupabaseConfigured,
  supabase,
} from '../services/supabaseClient';

import {
  canAccess,
  hasAnyRole,
  hasRole,
  isActiveUser,
} from '../services/rbac';

const AUTH_SESSION_KEY = 'hsims_demo_user_id_v1';

const AuthContext = createContext(null);

export function AuthProvider({
  children,
  store = hsimsStore,
  initialUser = null,
}) {
  const [userId, setUserId] = useState(() => {
    if (isSupabaseConfigured) return null;
    if (initialUser) return initialUser.user_id;

    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(AUTH_SESSION_KEY) || null;
    }

    return null;
  });

  const [supabaseUser, setSupabaseUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(
    Boolean(isSupabaseConfigured && supabase)
  );
  const [authError, setAuthError] = useState(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setTick((t) => t + 1);
    });
    return unsub;
  }, [store]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let active = true;

    const fetchProfile = async (authUser) => {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select(
          'user_id, full_name, email, department, is_active, user_roles!user_roles_user_id_fkey(roles(role_code))'
        )
        .eq('user_id', authUser.id)
        .single();

      if (!active) return null;

      if (error || !profile) {
        return null;
      }

      return {
        ...profile,
        roles: (profile.user_roles || [])
          .map((ur) => ur.roles?.role_code)
          .filter(Boolean),
      };
    };

    const loadSession = async () => {
      setAuthLoading(true);
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active) return;

        if (error || !data?.session?.user) {
          setSupabaseUser(null);
          return;
        }

        const mapped = await fetchProfile(data.session.user);
        if (!active) return;

        if (!mapped || !mapped.is_active) {
          await supabase.auth.signOut();
          setSupabaseUser(null);
          return;
        }

        setSupabaseUser(mapped);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!active) return;

        if (!session?.user) {
          setSupabaseUser(null);
          setAuthLoading(false);
          return;
        }

        setAuthLoading(true);
        try {
          const mapped = await fetchProfile(session.user);
          if (!active) return;

          if (!mapped || !mapped.is_active) {
            await supabase.auth.signOut();
            setSupabaseUser(null);
            return;
          }

          setSupabaseUser(mapped);
        } finally {
          if (active) setAuthLoading(false);
        }
      }
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Strict separation: Supabase mode NEVER falls back to local sandbox store
  const currentUser = useMemo(() => {
    if (isSupabaseConfigured) {
      return supabaseUser;
    }

    if (initialUser && !userId) {
      return initialUser;
    }

    if (!userId) {
      return null;
    }

    return store.getStaffById(userId);
  }, [supabaseUser, initialUser, userId, store]);

  const loginWithEmail = async (email, password = '') => {
    setAuthError(null);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setAuthError(error.message);
        throw error;
      }

      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select(
          'user_id, full_name, email, department, is_active, user_roles!user_roles_user_id_fkey(roles(role_code))'
        )
        .eq('user_id', data.user.id)
        .single();

      if (profErr || !profile || !profile.is_active) {
        await supabase.auth.signOut();
        const err = new Error(
          'Account is inactive or not provisioned in HSIMS.'
        );
        setAuthError(err.message);
        throw err;
      }

      const mapped = {
        ...profile,
        roles: (profile.user_roles || [])
          .map((ur) => ur.roles?.role_code)
          .filter(Boolean),
      };

      setSupabaseUser(mapped);
      return mapped;
    }

    const staff = store.authenticateByEmail(email);
    setUserId(staff.user_id);

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AUTH_SESSION_KEY, staff.user_id);
    }

    return staff;
  };

  const requestPasswordReset = async (email) => {
    setAuthError(null);

    if (!isSupabaseConfigured || !supabase) {
      const err = new Error(
        'Password recovery is not available in Local Sandbox mode.'
      );
      setAuthError(err.message);
      throw err;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error('Please enter your registered email address.');
    }

    const redirectTo = `${window.location.origin}/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(
      normalizedEmail,
      { redirectTo }
    );

    if (error) {
      setAuthError(error.message);
      throw error;
    }

    return true;
  };

  const updatePassword = async (newPassword) => {
    setAuthError(null);

    if (!isSupabaseConfigured || !supabase) {
      const err = new Error(
        'Password update is not available in Local Sandbox mode.'
      );
      setAuthError(err.message);
      throw err;
    }

    if (!newPassword || newPassword.length < 8) {
      throw new Error('Password must contain at least 8 characters.');
    }

    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      setAuthError(error.message);
      throw error;
    }

    return data.user;
  };

  const logout = async () => {
    setAuthError(null);

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(error.message);
        throw error;
      }
      setSupabaseUser(null);
    }

    setUserId(null);

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(AUTH_SESSION_KEY);
    }
  };

  const value = {
    user: currentUser,
    isAuthenticated: !authLoading && isActiveUser(currentUser),
    isDeactivated: Boolean(currentUser && !currentUser.is_active),
    authLoading,
    isSupabaseMode: isSupabaseConfigured,
    authError,
    loginWithEmail,
    requestPasswordReset,
    updatePassword,
    logout,
    can: (permission) => canAccess(currentUser, permission),
    hasRole: (code) => hasRole(currentUser, code),
    hasAnyRole: (codes) => hasAnyRole(currentUser, codes),
    store,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}