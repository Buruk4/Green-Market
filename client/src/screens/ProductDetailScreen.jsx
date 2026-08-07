import { useState, useRef, useCallback } from 'react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import './ProductDetailScreen.css';

export default function ProductDetailScreen({ product, onBack, onBuyNow, onCartClick }) {
  const [currentImage, setCurrentImage] = useState(0);
  const [addedToCart, setAddedToCart] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const { addItem, itemCount } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  // Swipe gesture tracking
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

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

  // Image Navigation
  const nextImage = useCallback(() => {
    setCurrentImage(prev => (prev + 1) % images.length);
  }, [images.length]);

  const prevImage = useCallback(() => {
    setCurrentImage(prev => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  // Touch Swipe Handlers
  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 40;

    if (diff > minSwipeDistance) {
      // Swiped left -> next image
      nextImage();
    } else if (diff < -minSwipeDistance) {
      // Swiped right -> prev image
      prevImage();
    }

    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  return (
    <div className="product-detail animate-fade-in">
      {/* Image Carousel */}
      <div
        className="product-detail__carousel"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <img
          src={images[currentImage]}
          alt={product.name}
          className="product-detail__main-image"
          onClick={() => setLightboxOpen(true)}
          title="Tap to expand"
        />

        {/* Tap to expand badge */}
        <div className="product-detail__expand-badge" onClick={() => setLightboxOpen(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 3 21 3 21 9" />
            <polyline points="9 21 3 21 3 15" />
            <line x1="21" y1="3" x2="14" y2="10" />
            <line x1="3" y1="21" x2="10" y2="14" />
          </svg>
          Tap to expand
        </div>

        {/* Arrow Controls */}
        {images.length > 1 && (
          <>
            <button
              className="product-detail__arrow left"
              onClick={(e) => { e.stopPropagation(); prevImage(); }}
              aria-label="Previous image"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <button
              className="product-detail__arrow right"
              onClick={(e) => { e.stopPropagation(); nextImage(); }}
              aria-label="Next image"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </>
        )}

        {/* Top Overlay buttons */}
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

      {/* Thumbnails row */}
      {images.length > 1 && (
        <div className="product-detail__thumbnails">
          {images.map((img, i) => (
            <button
              key={i}
              className={`product-detail__thumb ${i === currentImage ? 'active' : ''}`}
              onClick={() => setCurrentImage(i)}
            >
              <img src={img} alt={`${product.name} thumbnail ${i + 1}`} />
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

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div className="lightbox-modal animate-fade-in" onClick={() => setLightboxOpen(false)}>
          <div className="lightbox-modal__header">
            <span className="lightbox-modal__title">{product.name} ({currentImage + 1}/{images.length})</span>
            <button 
              className="lightbox-modal__close" 
              onClick={() => setLightboxOpen(false)} 
              aria-label="Close fullscreen view"
            >
              ✕
            </button>
          </div>

          <div 
            className="lightbox-modal__body" 
            onClick={(e) => e.stopPropagation()}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <img
              src={images[currentImage]}
              alt={product.name}
              className="lightbox-modal__image animate-scale-in"
            />

            {images.length > 1 && (
              <>
                <button
                  className="lightbox-modal__arrow left"
                  onClick={prevImage}
                  aria-label="Previous image"
                >
                  ‹
                </button>
                <button
                  className="lightbox-modal__arrow right"
                  onClick={nextImage}
                  aria-label="Next image"
                >
                  ›
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
