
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
    if (initialUser) return initialUser.user_id;

    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(AUTH_SESSION_KEY) || null;
    }

    return null;
  });

  const [supabaseUser, setSupabaseUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [, setTick] = useState(0);

  // Subscribe to local store changes
  useEffect(() => {
    const unsub = store.subscribe(() => {
      setTick((t) => t + 1);
    });

    return unsub;
  }, [store]);

  // Restore Supabase session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return undefined;
    }

    let active = true;

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active || error || !data?.session?.user) return;

      const u = data.session.user;

      const { data: profile } = await supabase
        .from('profiles')
        .select(
          'user_id, full_name, email, department, is_active, user_roles!user_roles_user_id_fkey(roles(role_code))'
        )
        .eq('user_id', u.id)
        .single();

      if (profile && active) {
        setSupabaseUser({
          ...profile,
          roles: (profile.user_roles || [])
            .map((ur) => ur.roles?.role_code)
            .filter(Boolean),
        });
      }
    };

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;

        if (!session) {
          setSupabaseUser(null);
        }
      }
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Current authenticated user
  const currentUser = useMemo(() => {
    if (isSupabaseConfigured && supabaseUser) {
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

  // Login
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

    // Local Sandbox authentication
    const staff = store.authenticateByEmail(email);

    setUserId(staff.user_id);

    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        AUTH_SESSION_KEY,
        staff.user_id
      );
    }

    return staff;
  };

  // Request password reset email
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
      {
        redirectTo,
      }
    );

    if (error) {
      setAuthError(error.message);
      throw error;
    }

    return true;
  };

  // Update password after password recovery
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
      throw new Error(
        'Password must contain at least 8 characters.'
      );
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

  // Logout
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

  // Authentication context
  const value = {
    user: currentUser,

    isAuthenticated: isActiveUser(currentUser),

    isDeactivated: Boolean(
      currentUser && !currentUser.is_active
    ),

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

// Custom authentication hook
export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return ctx;
}
