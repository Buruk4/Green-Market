import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import Header from '../components/Header';
import './ProfileScreen.css';

export default function ProfileScreen({ 
  onBack, 
  onCartClick, 
  onShareClick, 
  onSettingsClick, 
  onProfileClick,
  onWishlistClick,
  onLogoClick
}) {
  const { user, stats, tgUser, signOut, updateProfile, initData, refreshUser } = useAuth();
  const { clearCart } = useCart();
  const { wishlistCount } = useWishlist();

  // Orders state
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Address edit modal/drawer state
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [pickupAddress, setPickupAddress] = useState(user?.pickupAddress || '');
  const [pickupPhone, setPickupPhone] = useState(user?.pickupPhone || '');
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressMsg, setAddressMsg] = useState({ type: '', text: '' });

  const firstName = user?.firstName || tgUser?.first_name || 'User';
  const username = user?.username || tgUser?.username || '';
  const photoUrl = user?.photoUrl || tgUser?.photo_url || '';
  const points = user?.points || stats?.points || 0;
  const orderCount = orders.length || stats?.orderCount || 0;

  // Fetch recent orders
  useEffect(() => {
    fetchOrders();
    if (refreshUser) refreshUser();
  }, []);

  useEffect(() => {
    if (user) {
      setPickupAddress(user.pickupAddress || '');
      setPickupPhone(user.pickupPhone || '');
    }
  }, [user]);

  async function fetchOrders() {
    setLoadingOrders(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/orders/my-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
      });
      const data = await res.json();
      if (res.ok && data.orders) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  }

  const handleSignOut = () => {
    clearCart();
    signOut();
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    setAddressMsg({ type: '', text: '' });

    const res = await updateProfile({
      pickupAddress: pickupAddress.trim(),
      pickupPhone: pickupPhone.trim(),
    });

    setSavingAddress(false);
    if (res.success) {
      setAddressMsg({ type: 'success', text: 'Pickup details updated!' });
      setTimeout(() => {
        setShowAddressModal(false);
        setAddressMsg({ type: '', text: '' });
      }, 1200);
    } else {
      setAddressMsg({ type: 'error', text: res.error || 'Failed to save address' });
    }
  };

  // Admin TG contact
  const handleMessageAdmin = () => {
    const tg = window.Telegram?.WebApp;
    if (tg?.openTelegramLink) {
      tg.openTelegramLink('https://t.me/@ClickAddisAdmin');
    } else {
      window.open('https://t.me/@ClickAddisAdmin', '_blank');
    }
  };

  const menuItems = [
    {
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      ),
      title: 'Wishlist',
      subtitle: `${wishlistCount} saved item${wishlistCount === 1 ? '' : 's'}`,
      action: onWishlistClick,
    },
    {
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      ),
      title: 'Pickup Address',
      subtitle: user?.pickupAddress ? user.pickupAddress : 'Tap to set default pickup address',
      action: () => setShowAddressModal(true),
    },
    {
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
      title: 'Help & Support',
      subtitle: 'Message Admin on Telegram (@ClickAddisAdmin)',
      action: handleMessageAdmin,
    },
    {
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
      title: 'Settings',
      subtitle: 'Preferences & notifications',
      action: onSettingsClick,
    },
  ];

  return (
    <div className="profile-screen">
      <Header 
        onCartClick={onCartClick} 
        onShareClick={onShareClick} 
        onProfileClick={onProfileClick}
        onLogoClick={onLogoClick} 
      />

      <div className="profile-screen__content animate-fade-in">
        {/* Profile card */}
        <div className="profile-screen__card">
          <div className="profile-screen__user">
            <div className="profile-screen__avatar">
              {photoUrl ? (
                <img src={photoUrl} alt={firstName} />
              ) : (
                <span className="profile-screen__avatar-fallback">
                  {firstName.charAt(0)}
                </span>
              )}
            </div>
            <div className="profile-screen__user-info">
              <h2 className="profile-screen__name">{firstName}</h2>
              {username && (
                <span className="profile-screen__username">@{username}</span>
              )}
            </div>
            <button className="profile-screen__settings-icon" onClick={onSettingsClick} aria-label="Settings">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>

          {/* Stats row */}
          <div className="profile-screen__stats">
            <div className="profile-screen__stat">
              <span className="profile-screen__stat-label">ORDERS</span>
              <span className="profile-screen__stat-value">{orderCount}</span>
            </div>
            <div className="profile-screen__stat" onClick={onWishlistClick} style={{ cursor: 'pointer' }}>
              <span className="profile-screen__stat-label">WISHLIST</span>
              <span className="profile-screen__stat-value">{wishlistCount}</span>
            </div>
            <div className="profile-screen__stat">
              <span className="profile-screen__stat-label">POINTS ⭐</span>
              <span className="profile-screen__stat-value">{points}</span>
            </div>
          </div>
        </div>

        {/* Default Pickup Address Card Banner if set */}
        <div className="profile-screen__address-banner" onClick={() => setShowAddressModal(true)}>
          <div className="profile-screen__address-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <div className="profile-screen__address-text">
            <span className="profile-screen__address-title">Default Pickup Address</span>
            <span className="profile-screen__address-value">
              {user?.pickupAddress ? `${user.pickupAddress} (${user.pickupPhone || 'No phone set'})` : 'Tap to add default pickup address for faster checkout'}
            </span>
          </div>
          <span className="profile-screen__address-edit">Edit</span>
        </div>

        {/* Recent orders */}
        <div className="profile-screen__section">
          <h3 className="profile-screen__section-title">Recent orders</h3>
          {loadingOrders ? (
            <div className="profile-screen__orders-loading">
              <span className="profile-screen__spinner" /> Loading orders...
            </div>
          ) : orders.length > 0 ? (
            <div className="profile-screen__orders-list">
              {orders.slice(0, 5).map((order) => (
                <div key={order._id} className="profile-order-card">
                  <div className="profile-order-card__header">
                    <span className="profile-order-card__date">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                    <span className={`profile-order-card__status ${order.status}`}>
                      {order.status}
                    </span>
                  </div>
                  <div className="profile-order-card__items">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="profile-order-card__item">
                        <span>{item.productName} × {item.quantity}</span>
                        <span>Br{(item.price * item.quantity).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                  <div className="profile-order-card__total">
                    <span>Total</span>
                    <span>Br{order.totalPrice?.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="profile-screen__empty-orders">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
              <p>No orders yet — your purchases will show up here.</p>
            </div>
          )}
        </div>

        {/* Menu items */}
        <div className="profile-screen__menu">
          {menuItems.map((item, i) => (
            <button
              key={i}
              className="profile-screen__menu-item"
              onClick={item.action || undefined}
            >
              <div className="profile-screen__menu-icon">{item.icon}</div>
              <div className="profile-screen__menu-content">
                <span className="profile-screen__menu-title">{item.title}</span>
                {item.subtitle && (
                  <span className="profile-screen__menu-subtitle">{item.subtitle}</span>
                )}
              </div>
              <svg className="profile-screen__menu-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          ))}
        </div>

        {/* Sign out */}
        <button className="profile-screen__sign-out" onClick={handleSignOut}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span>Sign out</span>
        </button>
      </div>

      {/* Pickup Address Edit Modal */}
      {showAddressModal && (
        <div className="profile-screen__modal-backdrop" onClick={() => setShowAddressModal(false)}>
          <div className="profile-screen__modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="profile-screen__modal-header">
              <h3>Default Pickup Address</h3>
              <button 
                className="profile-screen__modal-close" 
                onClick={() => setShowAddressModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveAddress} className="profile-screen__modal-form">
              <p className="profile-screen__modal-desc">
                Set your default pickup address & phone number so it automatically fills when you place an order.
              </p>
              <div className="profile-screen__field">
                <label>PICKUP ADDRESS</label>
                <input
                  type="text"
                  placeholder="e.g. Bole Medhanialem, Addis Ababa"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  required
                />
              </div>
              <div className="profile-screen__field">
                <label>PHONE NUMBER</label>
                <input
                  type="tel"
                  placeholder="0912345678"
                  value={pickupPhone}
                  onChange={(e) => setPickupPhone(e.target.value)}
                />
              </div>

              {addressMsg.text && (
                <div className={`profile-screen__msg ${addressMsg.type}`}>
                  {addressMsg.type === 'success' ? '✓' : '⚠️'} {addressMsg.text}
                </div>
              )}

              <button 
                type="submit" 
                className="profile-screen__modal-save" 
                disabled={savingAddress}
              >
                {savingAddress ? 'Saving...' : 'SAVE ADDRESS'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
