import { useState, useCallback, memo } from 'react';
import { useWishlist } from '../context/WishlistContext';
import './ProductCard.css';

function ProductCard({ product, onSelect }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const { isWishlisted, toggleWishlist } = useWishlist();

  const liked = isWishlisted(product._id);
  const mainImage = product.images?.[0] || 'https://via.placeholder.com/300x300?text=No+Image';

  const handleImgLoad = useCallback(() => setImgLoaded(true), []);

  const handleLike = useCallback((e) => {
    e.stopPropagation();
    toggleWishlist(product._id);
  }, [toggleWishlist, product._id]);

  const handleSelect = useCallback(() => onSelect(product), [onSelect, product]);

  return (
    <div className="product-card animate-fade-in-up" onClick={handleSelect}>
      <div className="product-card__image-wrap">
        {!imgLoaded && <div className="product-card__skeleton" />}
        <img
          src={mainImage}
          alt={product.name}
          className={`product-card__image ${imgLoaded ? 'loaded' : ''}`}
          onLoad={handleImgLoad}
          loading="lazy"
        />
        <button
          className={`product-card__heart ${liked ? 'liked' : ''}`}
          onClick={handleLike}
          aria-label={liked ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      <div className="product-card__info">
        <h3 className="product-card__name">{product.name}</h3>
        <div className="product-card__price">
          <span className="product-card__price-label">From</span>
          <span className="product-card__price-value">Br{product.price.toLocaleString()}</span>
        </div>
        <button
          className={`product-card__action ${!product.inStock ? 'out-of-stock' : ''}`}
          disabled={!product.inStock}
        >
          {product.inStock ? 'Select options' : 'Out of stock'}
        </button>
      </div>
    </div>
  );
}

export default memo(ProductCard);
