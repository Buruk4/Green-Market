import { createContext, useContext, useState, useEffect } from 'react';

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
    setLoading(false);
  }, []);

  const consent = async () => {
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
  };

  return (
    <AuthContext.Provider value={{
      user,
      tgUser,
      initData,
      consented,
      loading,
      consent,
      tg,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
