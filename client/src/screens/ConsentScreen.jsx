import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo.jpg';
import './ConsentScreen.css';

export default function ConsentScreen() {
  const { tgUser, consent } = useAuth();
  const firstName = tgUser?.first_name || 'there';
  const username = tgUser?.username || '';
  const photoUrl = tgUser?.photo_url || '';

  return (
    <div className="consent-screen">
      {/* Background blurred overlay */}
      <div className="consent-screen__backdrop" />

      {/* Bottom sheet card */}
      <div className="consent-screen__sheet animate-slide-up">
        <div className="consent-screen__handle" />

        {/* Logo */}
        <div className="consent-screen__logo">
          <img src={logo} alt="Click Addis" />
        </div>

        {/* Welcome */}
        <h1 className="consent-screen__title">
          Welcome, {firstName} 🧡
        </h1>
        <p className="consent-screen__subtitle">
          Continue with your Telegram account to shop, save items, and track your orders.
        </p>

        {/* Profile card */}
        <div className="consent-screen__profile">
          <div className="consent-screen__avatar">
            {photoUrl ? (
              <img src={photoUrl} alt={firstName} />
            ) : (
              <span className="consent-screen__avatar-fallback">
                {firstName.charAt(0)}
              </span>
            )}
          </div>
          <div className="consent-screen__profile-info">
            <span className="consent-screen__profile-name">{firstName}</span>
            {username && (
              <span className="consent-screen__profile-username">@{username}</span>
            )}
          </div>
          <div className="consent-screen__verified">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="var(--green-500)">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
          </div>
        </div>

        {/* CTA */}
        <button className="consent-screen__btn" onClick={consent}>
          CONTINUE WITH TELEGRAM
        </button>

        {/* Disclaimer */}
        <p className="consent-screen__disclaimer">
          We only use your Telegram name and photo to personalize your experience.
        </p>
      </div>
    </div>
  );
}
