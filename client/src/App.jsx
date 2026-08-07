import { useState, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ConsentScreen from './screens/ConsentScreen';
import StoreScreen from './screens/StoreScreen';
import ProductDetailScreen from './screens/ProductDetailScreen';
import CartScreen from './screens/CartScreen';
import OrderScreen from './screens/OrderScreen';
import OrderConfirmationScreen from './screens/OrderConfirmationScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import './App.css';

// Screen names for the router
const SCREENS = {
  CONSENT: 'consent',
  STORE: 'store',
  PRODUCT_DETAIL: 'product_detail',
  CART: 'cart',
  ORDER: 'order',
  CONFIRMATION: 'confirmation',
  PROFILE: 'profile',
  SETTINGS: 'settings',
};

function AppRouter() {
  const { consented, loading } = useAuth();
  const [screen, setScreen] = useState(SCREENS.STORE);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [confirmationPhone, setConfirmationPhone] = useState('');

  if (loading) {
    return (
      <div className="app-loading">
        <div className="app-loading__spinner" />
        <span>Loading Click Addis...</span>
      </div>
    );
  }

  // Show consent screen if not yet consented
  if (!consented) {
    return <ConsentScreen />;
  }

  const handleProductSelect = (product) => {
    setSelectedProduct(product);
    setScreen(SCREENS.PRODUCT_DETAIL);
  };

  const handleBack = () => {
    setScreen(SCREENS.STORE);
    setSelectedProduct(null);
  };

  const handleCartClick = () => {
    setScreen(SCREENS.CART);
  };

  const handleCheckout = () => {
    setScreen(SCREENS.ORDER);
  };

  const handleBuyNow = () => {
    setScreen(SCREENS.CART);
  };

  const handleOrderComplete = (phone) => {
    setConfirmationPhone(phone);
    setScreen(SCREENS.CONFIRMATION);
  };

  const handleContinueShopping = () => {
    setScreen(SCREENS.STORE);
    setSelectedProduct(null);
  };

  const handleProfileClick = () => {
    setScreen(SCREENS.PROFILE);
  };

  const handleSettingsClick = () => {
    setScreen(SCREENS.SETTINGS);
  };

  const handleShare = () => {
    const tg = window.Telegram?.WebApp;
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent('Check out Click Addis! 🛒')}`);
    }
  };

  switch (screen) {
    case SCREENS.STORE:
      return (
        <StoreScreen
          onProductSelect={handleProductSelect}
          onCartClick={handleCartClick}
          onProfileClick={handleProfileClick}
        />
      );

    case SCREENS.PRODUCT_DETAIL:
      return selectedProduct ? (
        <ProductDetailScreen
          product={selectedProduct}
          onBack={handleBack}
          onBuyNow={handleBuyNow}
          onCartClick={handleCartClick}
        />
      ) : (
        <StoreScreen
          onProductSelect={handleProductSelect}
          onCartClick={handleCartClick}
          onProfileClick={handleProfileClick}
        />
      );

    case SCREENS.CART:
      return (
        <CartScreen
          onBack={handleBack}
          onCheckout={handleCheckout}
          onCartClick={handleCartClick}
          onProfileClick={handleProfileClick}
        />
      );

    case SCREENS.ORDER:
      return (
        <OrderScreen
          onBack={() => setScreen(SCREENS.CART)}
          onOrderComplete={handleOrderComplete}
        />
      );

    case SCREENS.CONFIRMATION:
      return (
        <OrderConfirmationScreen
          phone={confirmationPhone}
          onContinueShopping={handleContinueShopping}
        />
      );

    case SCREENS.PROFILE:
      return (
        <ProfileScreen
          onBack={handleBack}
          onCartClick={handleCartClick}
          onShareClick={handleShare}
          onSettingsClick={handleSettingsClick}
          onProfileClick={handleProfileClick}
        />
      );

    case SCREENS.SETTINGS:
      return (
        <SettingsScreen
          onBack={() => setScreen(SCREENS.PROFILE)}
        />
      );

    default:
      return (
        <StoreScreen
          onProductSelect={handleProductSelect}
          onCartClick={handleCartClick}
          onProfileClick={handleProfileClick}
        />
      );
  }
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <div className="app">
          <AppRouter />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}
