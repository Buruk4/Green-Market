import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ConsentScreen from './screens/ConsentScreen';
import StoreScreen from './screens/StoreScreen';
import ProductDetailScreen from './screens/ProductDetailScreen';
import CartScreen from './screens/CartScreen';
import OrderScreen from './screens/OrderScreen';
import OrderConfirmationScreen from './screens/OrderConfirmationScreen';
import './App.css';

// Screen names for the router
const SCREENS = {
  CONSENT: 'consent',
  STORE: 'store',
  PRODUCT_DETAIL: 'product_detail',
  CART: 'cart',
  ORDER: 'order',
  CONFIRMATION: 'confirmation',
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
        <span>Loading Green Market...</span>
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

  switch (screen) {
    case SCREENS.STORE:
      return (
        <StoreScreen
          onProductSelect={handleProductSelect}
          onCartClick={handleCartClick}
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
        />
      );

    case SCREENS.CART:
      return (
        <CartScreen
          onBack={handleBack}
          onCheckout={handleCheckout}
          onCartClick={handleCartClick}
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

    default:
      return (
        <StoreScreen
          onProductSelect={handleProductSelect}
          onCartClick={handleCartClick}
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
