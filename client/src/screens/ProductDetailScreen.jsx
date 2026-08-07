import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import './ProductDetailScreen.css';

export default function ProductDetailScreen({ product, onBack, onBuyNow, onCartClick }) {
  const [currentImage, setCurrentImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);
  const { addItem, itemCount } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const liked = isWishlisted(product._id);

  const images = product.images?.length > 0
    ? product.images
    : ['https://via.placeholder.com/600x600?text=No+Image'];

  const handleAddToCart = () => {
    addItem(product);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 1500);
  };

  const handleBuyNow = () => {
    addItem(product);
    onBuyNow();
  };

  const handleShare = () => {
    const tg = window.Telegram?.WebApp;
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(`Check out ${product.name} on Click Addis! 🛒`)}`);
    }
  };

  return (
    <div className="product-detail animate-fade-in">
      {/* Image Carousel */}
      <div className="product-detail__carousel">
        <img
          src={images[currentImage]}
          alt={product.name}
          className="product-detail__main-image"
        />

        {/* Overlay buttons */}
        <button className="product-detail__overlay-btn back" onClick={onBack} aria-label="Go back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="product-detail__overlay-actions">
          <button className="product-detail__overlay-btn" onClick={handleShare} aria-label="Share">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
          </button>
          <button
            className={`product-detail__overlay-btn ${liked ? 'liked' : ''}`}
            onClick={() => toggleWishlist(product._id)}
            aria-label="Wishlist"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
          <button className="product-detail__overlay-btn cart-badge" onClick={onCartClick} aria-label="Cart">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="1" y="6" width="22" height="15" rx="2" ry="2" /><path d="M16 6V4a4 4 0 0 0-8 0v2" />
            </svg>
            {itemCount > 0 && <span className="product-detail__badge">{itemCount}</span>}
          </button>
        </div>

        {/* Dot indicators */}
        {images.length > 1 && (
          <div className="product-detail__dots">
            {images.map((_, i) => (
              <button
                key={i}
                className={`product-detail__dot ${i === currentImage ? 'active' : ''}`}
                onClick={() => setCurrentImage(i)}
              />
            ))}
            <span className="product-detail__counter">{currentImage + 1}/{images.length}</span>
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="product-detail__thumbnails">
          {images.map((img, i) => (
            <button
              key={i}
              className={`product-detail__thumb ${i === currentImage ? 'active' : ''}`}
              onClick={() => setCurrentImage(i)}
            >
              <img src={img} alt={`${product.name} ${i + 1}`} />
            </button>
          ))}
        </div>
      )}

      {/* Product Info */}
      <div className="product-detail__info">
        <div className="product-detail__header">
          <h1 className="product-detail__name">{product.name}</h1>
          <span className="product-detail__price">Br{product.price.toLocaleString()}</span>
        </div>

        {product.description && (
          <p className="product-detail__description">{product.description}</p>
        )}
      </div>

      {/* Action buttons */}
      <div className="product-detail__actions">
        <button
          className={`product-detail__add-to-cart ${addedToCart ? 'added' : ''}`}
          onClick={handleAddToCart}
          disabled={!product.inStock}
        >
          {addedToCart ? '✓ Added!' : 'Add to Cart'}
          {itemCount > 0 && !addedToCart && (
            <span className="product-detail__cart-count">{itemCount}</span>
          )}
        </button>
        <button
          className="product-detail__buy-now"
          onClick={handleBuyNow}
          disabled={!product.inStock}
        >
          Buy Now · Br{product.price.toLocaleString()}
        </button>
      </div>
    </div>
  );
}
