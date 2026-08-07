import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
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
      }
    } catch (err) {
      console.error('Returning user check failed:', err);
      // If check fails, will show consent screen as normal
    } finally {
      setLoading(false);
    }
  }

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
      }
    } catch (err) {
      console.error('Consent failed:', err);
      // In dev mode without backend, still allow proceeding
      setUser({
        firstName: tgUser?.first_name || 'Guest',
        username: tgUser?.username || 'guest',
        photoUrl: tgUser?.photo_url || '',
        telegramId: tgUser?.id || 0,
      });
      setConsented(true);
    }
  }, [initData, tgUser]);

  const signOut = useCallback(() => {
    setUser(null);
    setConsented(false);
  }, []);

  const value = useMemo(() => ({
    user,
    tgUser,
    initData,
    consented,
    loading,
    consent,
    signOut,
    tg,
  }), [user, tgUser, initData, consented, loading, consent, signOut, tg]);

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
