import Header from '../components/Header';
import { useCart } from '../context/CartContext';
import './CartScreen.css';

export default function CartScreen({ onBack, onCheckout, onCartClick, onProfileClick }) {
  const { items, updateQuantity, removeItem, totalPrice } = useCart();

  if (items.length === 0) {
    return (
      <div className="cart-screen">
        <Header onCartClick={onCartClick} onProfileClick={onProfileClick} />
        <div className="cart-screen__empty">
          <span className="cart-screen__empty-icon">🛒</span>
          <h2>Your cart is empty</h2>
          <p>Add some products to get started!</p>
          <button className="cart-screen__back-btn" onClick={onBack}>
            Browse Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-screen">
      <Header onCartClick={onCartClick} onProfileClick={onProfileClick} />

      <div className="cart-screen__content">
        {/* Title */}
        <div className="cart-screen__title-row">
          <button className="cart-screen__back" onClick={onBack} aria-label="Back">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="cart-screen__title">Your Order</h1>
        </div>

        {/* Cart items */}
        <div className="cart-screen__items stagger-children">
          {items.map(({ product, quantity }) => (
            <div key={product._id} className="cart-item">
              <div className="cart-item__image">
                <img src={product.images?.[0] || 'https://via.placeholder.com/80'} alt={product.name} loading="lazy" />
              </div>
              <div className="cart-item__info">
                <h3 className="cart-item__name">{product.name}</h3>
                <span className="cart-item__price">Br{(product.price * quantity).toLocaleString()}</span>
              </div>
              <div className="cart-item__controls">
                <div className="cart-item__qty">
                  <button
                    className="cart-item__qty-btn"
                    onClick={() => updateQuantity(product._id, quantity - 1)}
                    aria-label="Decrease"
                  >
                    −
                  </button>
                  <span className="cart-item__qty-value">{quantity}</span>
                  <button
                    className="cart-item__qty-btn"
                    onClick={() => updateQuantity(product._id, quantity + 1)}
                    aria-label="Increase"
                  >
                    +
                  </button>
                </div>
                <button
                  className="cart-item__delete"
                  onClick={() => removeItem(product._id)}
                  aria-label="Remove item"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="cart-screen__summary">
          <div className="cart-screen__row">
            <span>Subtotal ({items.length})</span>
            <span>Br{totalPrice.toLocaleString()}</span>
          </div>
          <div className="cart-screen__row muted">
            <span>Shipping</span>
            <span>Calculated at next step</span>
          </div>
          <div className="cart-screen__row total">
            <span>Total</span>
            <span>Br{totalPrice.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Checkout Button */}
      <button className="cart-screen__checkout" onClick={onCheckout}>
        CHECKOUT · Br{totalPrice.toLocaleString()}
      </button>
    </div>
  );
}
