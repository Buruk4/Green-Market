import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import './OrderScreen.css';

export default function OrderScreen({ onBack, onOrderComplete }) {
  const { initData, tg, user } = useAuth();
  const { items, totalPrice, clearCart } = useCart();
  
  // Pre-fill phone and pickup address from user profile if available
  const [phone, setPhone] = useState(user?.pickupPhone || '');
  const [pickupAddress, setPickupAddress] = useState(user?.pickupAddress || '');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.pickupPhone && !phone) {
      setPhone(user.pickupPhone);
    }
    if (user?.pickupAddress && !pickupAddress) {
      setPickupAddress(user.pickupAddress);
    }
  }, [user]);

  const handleRequestContact = useCallback(() => {
    if (tg?.requestContact) {
      tg.requestContact((shared, contact) => {
        if (shared && contact?.phone_number) {
          setPhone(contact.phone_number);
        }
      });
    }
  }, [tg]);

  const validateInputs = () => {
    const trimmedPhone = phone.trim();
    const trimmedAddress = pickupAddress.trim();
    const trimmedEmail = email.trim();

    if (!trimmedPhone) {
      return 'Phone number is required';
    }
    
    // Ethiopian & standard phone format check
    const cleanPhone = trimmedPhone.replace(/[\s\-()]/g, '');
    const isETFormat = /^(\+251|0)[79]\d{8}$/.test(cleanPhone);
    const isGeneralFormat = /^\+?\d{9,13}$/.test(cleanPhone);

    if (!isETFormat && !isGeneralFormat) {
      return 'Please enter a valid phone number (e.g. 0912345678 or +251912345678)';
    }

    if (!trimmedAddress) {
      return 'Pickup address is required';
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address';
    }

    return null;
  };

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError('');

    const valError = validateInputs();
    if (valError) {
      setError(valError);
      return;
    }

    setSubmitting(true);
    try {
      const orderItems = items.map(({ product, quantity }) => ({
        productId: product._id,
        quantity,
      }));

      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData,
          items: orderItems,
          phone: phone.trim(),
          pickupAddress: pickupAddress.trim(),
          email: email.trim(),
          note: note.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.order) {
        clearCart();
        onOrderComplete(phone.trim());
      } else {
        setError(data.error || 'Something went wrong. Please try again.');
      }
    } catch (err) {
      console.error('Order submit failed:', err);
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [phone, pickupAddress, email, note, items, initData, clearCart, onOrderComplete]);

  return (
    <div className="order-screen animate-fade-in">
      <div className="order-screen__header">
        <button className="order-screen__back" onClick={onBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 className="order-screen__title">Complete Your Order</h1>
      </div>

      {/* Order summary */}
      <div className="order-screen__summary">
        <div className="order-screen__summary-title">Order Summary</div>
        {items.map(({ product, quantity }) => (
          <div key={product._id} className="order-screen__summary-item">
            <span>{product.name} × {quantity}</span>
            <span>Br{(product.price * quantity).toLocaleString()}</span>
          </div>
        ))}
        <div className="order-screen__summary-total">
          <span>Total</span>
          <span>Br{totalPrice.toLocaleString()}</span>
        </div>
      </div>

      {/* Contact form */}
      <form className="order-screen__form" onSubmit={handleSubmit}>
        <div className="order-screen__helper">
          💡 No payment needed now — we'll share your order with the seller, and they'll contact you directly to confirm and arrange payment/delivery.
        </div>

        {user?.pickupAddress && (
          <div className="order-screen__default-notice">
            ✓ Auto-filled your saved default address and phone from profile. You can edit them below.
          </div>
        )}

        <div className="order-screen__field">
          <label className="order-screen__label">PHONE NUMBER *</label>
          <div className="order-screen__input-wrap">
            <input
              type="tel"
              className="order-screen__input"
              placeholder="0912345678"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError('');
              }}
              required
            />
            <button
              type="button"
              className="order-screen__contact-btn"
              onClick={handleRequestContact}
              title="Auto-fill from Telegram"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </button>
          </div>
        </div>

        <div className="order-screen__field">
          <label className="order-screen__label">PICKUP ADDRESS *</label>
          <input
            type="text"
            className="order-screen__input"
            placeholder="Enter your pickup address (e.g. Bole Atlas, Addis Ababa)"
            value={pickupAddress}
            onChange={(e) => {
              setPickupAddress(e.target.value);
              if (error) setError('');
            }}
            required
          />
        </div>

        <div className="order-screen__field">
          <label className="order-screen__label">EMAIL ADDRESS (OPTIONAL)</label>
          <input
            type="email"
            className="order-screen__input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        <div className="order-screen__field">
          <label className="order-screen__label">NOTE (OPTIONAL)</label>
          <textarea
            className="order-screen__textarea"
            placeholder="Anything the seller should know?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />
        </div>

        {error && (
          <div className="order-screen__error">
            ⚠️ {error}
          </div>
        )}

        <button
          type="submit"
          className="order-screen__submit"
          disabled={submitting}
        >
          {submitting ? (
            <span className="order-screen__spinner" />
          ) : (
            'SUBMIT ORDER'
          )}
        </button>
      </form>
    </div>
  );
}
