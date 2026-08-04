import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import './OrderConfirmationScreen.css';

export default function OrderConfirmationScreen({ phone, onContinueShopping }) {
  const { tg } = useAuth();

  useEffect(() => {
    // Optional: close the Mini App after a delay
    // Uncomment if desired:
    // const timer = setTimeout(() => tg?.close(), 5000);
    // return () => clearTimeout(timer);
  }, []);

  return (
    <div className="confirmation-screen animate-fade-in">
      <div className="confirmation-screen__content animate-scale-in">
        {/* Animated checkmark */}
        <div className="confirmation-screen__check-circle">
          <svg width="48" height="48" viewBox="0 0 52 52">
            <circle className="confirmation-screen__circle" cx="26" cy="26" r="25" fill="none" stroke="var(--green-500)" strokeWidth="2" />
            <path className="confirmation-screen__check" fill="none" stroke="var(--green-500)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
          </svg>
        </div>

        <h1 className="confirmation-screen__title">Order Sent! 🎉</h1>
        <p className="confirmation-screen__message">
          The seller will contact you shortly on <strong>{phone}</strong> to confirm and arrange payment/delivery.
        </p>

        <div className="confirmation-screen__info">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--green-600)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span>You can also check your Telegram messages for order updates.</span>
        </div>

        <button className="confirmation-screen__btn" onClick={onContinueShopping}>
          Continue Shopping
        </button>

        <button className="confirmation-screen__close" onClick={() => tg?.close()}>
          Close
        </button>
      </div>
    </div>
  );
}
