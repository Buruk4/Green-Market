import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ orderCount: 0, wishlistCount: 0, points: 0 });
  const [consented, setConsented] = useState(false);
  const [loading, setLoading] = useState(true);

  // Get Telegram user info from WebApp SDK
  const tg = window.Telegram?.WebApp;
  const tgUser = tg?.initDataUnsafe?.user || null;
  const initData = tg?.initData || '';

  useEffect(() => {
    // Signal to Telegram that the app is ready
    if (tg) {
      tg.ready();
      tg.expand();
    }

    // Check if this is a returning user
    checkReturningUser();
  }, []);

  async function checkReturningUser() {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/auth/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
      });
      const data = await res.json();

      if (data.exists && data.user) {
        // Returning user — skip consent screen
        setUser(data.user);
        setConsented(true);
        fetchProfileStats();
      }
    } catch (err) {
      console.error('Returning user check failed:', err);
    } finally {
      setLoading(false);
    }
  }

  const fetchProfileStats = useCallback(async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/auth/profile/get`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error('Failed to fetch profile stats:', err);
    }
  }, [initData]);

  const updateProfile = useCallback(async (profileData) => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/auth/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, ...profileData }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUser(data.user);
        return { success: true, user: data.user };
      } else {
        return { success: false, error: data.error || 'Failed to update profile' };
      }
    } catch (err) {
      console.error('Update profile failed:', err);
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, [initData]);

  const consent = useCallback(async () => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/auth/consent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        setConsented(true);
        fetchProfileStats();
      }
    } catch (err) {
      console.error('Consent failed:', err);
      // In dev mode without backend, still allow proceeding
      setUser({
        firstName: tgUser?.first_name || 'Guest',
        username: tgUser?.username || 'guest',
        photoUrl: tgUser?.photo_url || '',
        telegramId: tgUser?.id || 0,
        pickupAddress: '',
        pickupPhone: '',
        points: 0,
      });
      setConsented(true);
    }
  }, [initData, tgUser, fetchProfileStats]);

  const signOut = useCallback(() => {
    setUser(null);
    setConsented(false);
  }, []);

  const value = useMemo(() => ({
    user,
    stats,
    tgUser,
    initData,
    consented,
    loading,
    consent,
    signOut,
    updateProfile,
    refreshUser: fetchProfileStats,
    tg,
  }), [user, stats, tgUser, initData, consented, loading, consent, signOut, updateProfile, fetchProfileStats, tg]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
