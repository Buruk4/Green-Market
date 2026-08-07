import { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './SettingsScreen.css';

export default function SettingsScreen({ onBack }) {
  const { user, tgUser, signOut, updateProfile } = useAuth();
  const { clearCart } = useCart();

  const firstName = user?.firstName || tgUser?.first_name || 'User';
  const username = user?.username || tgUser?.username || '';
  const photoUrl = user?.photoUrl || tgUser?.photo_url || '';

  // Settings state (persisted to localStorage & server)
  const [language, setLanguage] = useState(() => localStorage.getItem('ca_lang') || 'EN');
  const [currency, setCurrency] = useState(() => localStorage.getItem('ca_currency') || 'Br');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('ca_dark') === 'true');
  const [pushNotifications, setPushNotifications] = useState(() => {
    if (user && user.pushNotifications !== undefined) return user.pushNotifications;
    return localStorage.getItem('ca_push') !== 'false';
  });
  const [biometric, setBiometric] = useState(() => localStorage.getItem('ca_bio') === 'true');

  const toggleLanguage = useCallback(() => {
    const newLang = language === 'EN' ? 'አማ' : 'EN';
    setLanguage(newLang);
    localStorage.setItem('ca_lang', newLang);
  }, [language]);

  const toggleCurrency = useCallback(() => {
    const newCur = currency === 'Br' ? 'USD' : 'Br';
    setCurrency(newCur);
    localStorage.setItem('ca_currency', newCur);
  }, [currency]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(prev => {
      localStorage.setItem('ca_dark', String(!prev));
      return !prev;
    });
  }, []);

  const togglePush = useCallback(async () => {
    const newValue = !pushNotifications;
    setPushNotifications(newValue);
    localStorage.setItem('ca_push', String(newValue));
    if (updateProfile) {
      await updateProfile({ pushNotifications: newValue });
    }
  }, [pushNotifications, updateProfile]);

  const toggleBiometric = useCallback(() => {
    setBiometric(prev => {
      localStorage.setItem('ca_bio', String(!prev));
      return !prev;
    });
  }, []);

  const handleClearCart = useCallback(() => {
    clearCart();
  }, [clearCart]);

  const handleSignOut = useCallback(() => {
    clearCart();
    signOut();
  }, [clearCart, signOut]);

  return (
    <div className="settings-screen animate-fade-in">
      <div className="settings-screen__header">
        <button className="settings-screen__back" onClick={onBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 className="settings-screen__title">Settings</h1>
      </div>

      <div className="settings-screen__content">
        {/* User card */}
        <div className="settings-screen__user-card">
          <div className="settings-screen__user-avatar">
            {photoUrl ? (
              <img src={photoUrl} alt={firstName} />
            ) : (
              <span className="settings-screen__avatar-fallback">
                {firstName.charAt(0)}
              </span>
            )}
          </div>
          <div className="settings-screen__user-info">
            <span className="settings-screen__user-name">{firstName}</span>
            {username && (
              <span className="settings-screen__user-username">@{username}</span>
            )}
          </div>
          <svg className="settings-screen__user-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>

        {/* Preferences */}
        <div className="settings-screen__section">
          <h3 className="settings-screen__section-label">PREFERENCES</h3>
          <div className="settings-screen__group">
            <div className="settings-screen__row">
              <div className="settings-screen__row-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <span className="settings-screen__row-label">Language</span>
              <div className="settings-screen__toggle-pills" onClick={toggleLanguage}>
                <span className={`settings-screen__pill ${language === 'EN' ? 'active' : ''}`}>EN</span>
                <span className={`settings-screen__pill ${language === 'አማ' ? 'active' : ''}`}>አማ</span>
              </div>
            </div>

            <div className="settings-screen__row">
              <div className="settings-screen__row-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <span className="settings-screen__row-label">Currency</span>
              <div className="settings-screen__toggle-pills" onClick={toggleCurrency}>
                <span className={`settings-screen__pill ${currency === 'Br' ? 'active' : ''}`}>Br</span>
                <span className={`settings-screen__pill ${currency === 'USD' ? 'active' : ''}`}>USD</span>
              </div>
            </div>

            <div className="settings-screen__row">
              <div className="settings-screen__row-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </div>
              <span className="settings-screen__row-label">Dark mode</span>
              <button
                className={`settings-screen__switch ${darkMode ? 'on' : ''}`}
                onClick={toggleDarkMode}
                aria-label="Toggle dark mode"
              >
                <span className="settings-screen__switch-thumb" />
              </button>
            </div>
          </div>
        </div>

        {/* Privacy & Security */}
        <div className="settings-screen__section">
          <h3 className="settings-screen__section-label">PRIVACY & SECURITY</h3>
          <div className="settings-screen__group">
            <div className="settings-screen__row">
              <div className="settings-screen__row-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </div>
              <span className="settings-screen__row-label">Push notifications</span>
              <button
                className={`settings-screen__switch ${pushNotifications ? 'on' : ''}`}
                onClick={togglePush}
                aria-label="Toggle push notifications"
              >
                <span className="settings-screen__switch-thumb" />
              </button>
            </div>

            <div className="settings-screen__row">
              <div className="settings-screen__row-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <span className="settings-screen__row-label">Biometric unlock</span>
              <button
                className={`settings-screen__switch ${biometric ? 'on' : ''}`}
                onClick={toggleBiometric}
                aria-label="Toggle biometric unlock"
              >
                <span className="settings-screen__switch-thumb" />
              </button>
            </div>
          </div>
        </div>

        {/* Data */}
        <div className="settings-screen__section">
          <h3 className="settings-screen__section-label">DATA</h3>
          <div className="settings-screen__group">
            <button className="settings-screen__row settings-screen__row--danger" onClick={handleClearCart}>
              <div className="settings-screen__row-icon settings-screen__row-icon--danger">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </div>
              <span className="settings-screen__row-label" style={{ color: '#dc2626' }}>Clear cart</span>
              <svg className="settings-screen__row-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>

            <button className="settings-screen__row settings-screen__row--danger" onClick={handleSignOut}>
              <div className="settings-screen__row-icon settings-screen__row-icon--danger">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </div>
              <span className="settings-screen__row-label" style={{ color: '#dc2626' }}>Sign out</span>
              <svg className="settings-screen__row-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Version */}
        <p className="settings-screen__version">Click Addis · v1.0.0</p>
      </div>
    </div>
  );
}
