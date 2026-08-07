import { useCallback } from 'react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import './WishlistScreen.css';

export default function WishlistScreen({ onBack, onProductSelect, onContinueShopping }) {
  const { wishlist, toggleWishlist, loading } = useWishlist();
  const { addItem } = useCart();

  const handleAddToCart = useCallback((product, e) => {
    e.stopPropagation();
    addItem(product);
  }, [addItem]);

  const handleRemove = useCallback((productId, e) => {
    e.stopPropagation();
    toggleWishlist(productId);
  }, [toggleWishlist]);

  return (
    <div className="wishlist-screen animate-fade-in">
      <div className="wishlist-screen__header">
        <button className="wishlist-screen__back" onClick={onBack} aria-label="Back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 className="wishlist-screen__title">My Wishlist</h1>
        <span className="wishlist-screen__count">{wishlist.length} items</span>
      </div>

      <div className="wishlist-screen__content">
        {loading ? (
          <div className="wishlist-screen__loading">
            <div className="wishlist-screen__spinner" />
            <p>Loading your saved items...</p>
          </div>
        ) : wishlist.length > 0 ? (
          <div className="wishlist-screen__list">
            {wishlist.map((item) => {
              const product = item.name ? item : item.product || item;
              const imageUrl = product.images?.[0] || 'https://via.placeholder.com/150';
              return (
                <div
                  key={product._id}
                  className="wishlist-card animate-fade-in-up"
                  onClick={() => onProductSelect(product)}
                >
                  <div className="wishlist-card__image-wrap">
                    <img src={imageUrl} alt={product.name} className="wishlist-card__image" />
                  </div>
                  <div className="wishlist-card__info">
                    <h3 className="wishlist-card__name">{product.name}</h3>
                    <div className="wishlist-card__price">Br{product.price?.toLocaleString()}</div>
                    <span className={`wishlist-card__stock ${product.inStock ? 'in' : 'out'}`}>
                      {product.inStock ? 'In stock' : 'Out of stock'}
                    </span>
                  </div>
                  <div className="wishlist-card__actions">
                    <button
                      className="wishlist-card__cart-btn"
                      onClick={(e) => handleAddToCart(product, e)}
                      disabled={!product.inStock}
                      title="Add to cart"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="1" y="6" width="22" height="15" rx="2" ry="2" />
                        <path d="M16 6V4a4 4 0 0 0-8 0v2" />
                      </svg>
                    </button>
                    <button
                      className="wishlist-card__remove-btn"
                      onClick={(e) => handleRemove(product._id, e)}
                      title="Remove"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="wishlist-screen__empty">
            <div className="wishlist-screen__empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" strokeWidth="1.5">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
            <h2>Your wishlist is empty</h2>
            <p>Save items you like to quickly find them later!</p>
            <button className="wishlist-screen__explore-btn" onClick={onContinueShopping}>
              EXPLORE PRODUCTS
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
