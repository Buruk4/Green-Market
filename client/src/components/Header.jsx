import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import logo from '../assets/logo.jpg';
import './Header.css';

export default function Header({ onCartClick, onShareClick, onProfileClick, onLogoClick }) {
  const { tgUser } = useAuth();
  const { itemCount, totalPrice } = useCart();

  return (
    <header className="header">
      <button 
        className="header__brand-btn" 
        onClick={onLogoClick} 
        aria-label="Go to store"
      >
        <div className="header__logo">
          <img src={logo} alt="Click Addis" className="header__logo-img" />
        </div>
        <span className="header__brand-name">Click Addis</span>
      </button>

      <div className="header__actions">
        {/* Share button */}
        <button className="header__icon-btn" onClick={onShareClick} aria-label="Share">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
            <polyline points="16 6 12 2 8 6" />
            <line x1="12" y1="2" x2="12" y2="15" />
          </svg>
        </button>

        {/* Cart button */}
        <button className="header__cart-btn" onClick={onCartClick} aria-label="View cart">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="6" width="22" height="15" rx="2" ry="2" />
            <path d="M16 6V4a4 4 0 0 0-8 0v2" />
          </svg>
          {itemCount > 0 && (
            <span className="header__cart-total">
              Br{totalPrice.toLocaleString()}
            </span>
          )}
          {itemCount > 0 && (
            <span className="header__cart-badge">{itemCount}</span>
          )}
        </button>

        {/* Profile avatar — clickable */}
        <button
          className="header__avatar-btn"
          onClick={onProfileClick}
          aria-label="Profile"
        >
          <div className="header__avatar">
            {tgUser?.photo_url ? (
              <img src={tgUser.photo_url} alt={tgUser.first_name} />
            ) : (
              <span className="header__avatar-fallback">
                {(tgUser?.first_name || 'G').charAt(0)}
              </span>
            )}
          </div>
        </button>
      </div>
    </header>
  );
}
