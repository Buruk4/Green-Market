import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { initData, consented, refreshUser } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch wishlist from server on mount/auth change
  const fetchWishlist = useCallback(async () => {
    if (!consented) return;
    setLoading(true);
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/wishlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData }),
      });
      const data = await res.json();
      if (res.ok && data.wishlist) {
        setWishlist(data.wishlist);
      }
    } catch (err) {
      console.error('Failed to fetch wishlist:', err);
    } finally {
      setLoading(false);
    }
  }, [initData, consented]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const toggleWishlist = useCallback(async (productId) => {
    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_URL}/api/wishlist/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, productId }),
      });
      const data = await res.json();
      if (res.ok && data.wishlist) {
        setWishlist(data.wishlist);
        if (refreshUser) refreshUser();
        return data.added;
      }
    } catch (err) {
      console.error('Failed to toggle wishlist:', err);
    }
    return false;
  }, [initData, refreshUser]);

  const isWishlisted = useCallback((productId) => {
    if (!productId) return false;
    return wishlist.some(item => (item._id || item) === productId);
  }, [wishlist]);

  const wishlistCount = useMemo(() => wishlist.length, [wishlist]);

  const value = useMemo(() => ({
    wishlist,
    loading,
    toggleWishlist,
    isWishlisted,
    wishlistCount,
    fetchWishlist,
  }), [wishlist, loading, toggleWishlist, isWishlisted, wishlistCount, fetchWishlist]);

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
