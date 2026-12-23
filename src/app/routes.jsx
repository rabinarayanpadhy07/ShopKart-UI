import React, { Component, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Link, useParams } from 'react-router-dom';
import HomePage from '@/pages/HomePage';

// Route-level code splitting for non-storefront and administrative pages
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const AdminLoginPage = lazy(() => import('@/pages/auth/AdminLoginPage'));
const ProductPage = lazy(() => import('@/pages/product/ProductPage'));
const CartPage = lazy(() => import('@/pages/cart/CartPage'));
const OrdersPage = lazy(() => import('@/pages/orders/OrdersPage'));
const WishlistPage = lazy(() => import('@/pages/wishlist/WishlistPage'));
const AddressesPage = lazy(() => import('@/pages/account/AddressesPage'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Route rendering failed:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 text-center">
          <h1 className="text-2xl font-bold text-ink">Something went wrong</h1>
          <p className="mt-2 max-w-sm text-sm text-ink-muted">
            We couldn't load this page. Try refreshing to recover.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover cursor-pointer"
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 text-center">
      <p className="text-6xl font-black text-brand">404</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">Page not found</h1>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-5 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand transition-colors"
      >
        Back to store
      </Link>
    </div>
  );
}

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-3 border-brand border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-ink-muted">Loading...</span>
      </div>
    </div>
  );
}

// Older links used /products/:id; keep them working.
function LegacyProductRedirect() {
  const { id } = useParams();
  return <Navigate to={`/product/${id}`} replace />;
}

export default function AppRoutes() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product/:productId" element={<ProductPage />} />

          <Route path="/products/:id" element={<LegacyProductRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/addresses" element={<AddressesPage />} />
          <Route path="/admin" element={<AdminLoginPage />} />
          <Route path="/admindashboard" element={<AdminDashboard />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}
