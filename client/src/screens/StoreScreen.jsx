import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import Header from '../components/Header';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import './StoreScreen.css';

const CATEGORIES = ['All','New Arrivals', 'Phones', 'Accessories', 'Under 5000 Br'];

function StoreScreen({ onProductSelect, onCartClick, onProfileClick, onLogoClick }) {
  const [products, setProducts] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [arrivalDays, setArrivalDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const { itemCount, totalPrice } = useCart();

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/products`);
      const data = await res.json();
      setProducts(data.products || []);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => {
      if (activeCategory === 'All') return true;
      if (activeCategory === 'New Arrivals') {
        const cutoff = Date.now() - arrivalDays * 24 * 60 * 60 * 1000;
        return new Date(p.createdAt).getTime() >= cutoff;
      }
      if (activeCategory === 'Under 5000 Br') return p.price < 5000;
      return p.category === activeCategory;
    });
    if (activeCategory === 'New Arrivals') {
      result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return result;
  }, [products, activeCategory, arrivalDays]);

  const handleShare = useCallback(() => {
    const tg = window.Telegram?.WebApp;
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent('Check out Click Addis! 🛒')}`);
    }
  }, []);

  const handleCategoryClick = useCallback((cat) => {
    setActiveCategory(cat);
  }, []);

  const handleHeaderLogoClick = useCallback(() => {
    setActiveCategory('All');
    if (onLogoClick) onLogoClick();
  }, [onLogoClick]);

  return (
    <div className="store-screen">
      <Header 
        onCartClick={onCartClick} 
        onShareClick={handleShare} 
        onProfileClick={onProfileClick}
        onLogoClick={handleHeaderLogoClick}
      />

      {/* Category filter pills */}
      <div className="store-screen__filters">
        <div className="store-screen__pills">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`store-screen__pill ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => handleCategoryClick(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Timeframe sub-pills for New Arrivals */}
      {activeCategory === 'New Arrivals' && (
        <div className="store-screen__sub-filters">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              className={`store-screen__sub-pill ${arrivalDays === d ? 'active' : ''}`}
              onClick={() => setArrivalDays(d)}
            >
              {d} Days
            </button>
          ))}
        </div>
      )}

      {/* Product grid */}
      <div className="store-screen__grid stagger-children">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="product-card-skeleton">
              <div className="product-card-skeleton__img" />
              <div className="product-card-skeleton__info">
                <div className="product-card-skeleton__line w-80" />
                <div className="product-card-skeleton__line w-50" />
                <div className="product-card-skeleton__btn" />
              </div>
            </div>
          ))
        ) : filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onSelect={onProductSelect}
            />
          ))
        ) : (
          <div className="store-screen__empty">
            <span className="store-screen__empty-icon">📦</span>
            <p>No products found in this category</p>
          </div>
        )}
      </div>

      {/* Sticky bottom bar when cart has items */}
      {itemCount > 0 && (
        <button className="store-screen__view-order animate-slide-up" onClick={onCartClick}>
          VIEW ORDER · Br{totalPrice.toLocaleString()}
        </button>
      )}
    </div>
  );
}

export default memo(StoreScreen);
