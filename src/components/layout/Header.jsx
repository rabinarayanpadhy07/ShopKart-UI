import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, User, ShoppingCart, Loader2, PackageSearch } from 'lucide-react';
import { getProductSuggestions } from '@/api/products';
import { getAddresses } from '@/api/addresses';
import Logo from '@/components/layout/Logo';
import { ProfileDropdown } from '@/components/layout/ProfileDropdown';
import { useToast } from '@/components/ui/Toast';
import { IMAGE_FALLBACK } from '@/lib/placeholder';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '@/lib/format';
import { getProductImage } from '@/lib/productImages';

export function Header({ cartCount = 0, username = 'Guest', onSearch, initialSearch = "" }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialSearch);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestQuery, setSuggestQuery] = useState('');
  const desktopBoxRef = useRef(null);
  const mobileBoxRef = useRef(null);
  const debounceRef = useRef(null);
  const abortControllerRef = useRef(null);
  const bumpTimerRef = useRef(null);
  const lastSearchTermRef = useRef(initialSearch);
  const [pincode, setPincode] = useState("423651");
  const [cartBump, setCartBump] = useState(false);
  const toast = useToast();

  // Keep search input synchronized with URL/route prop changes
  useEffect(() => {
    setQuery(initialSearch);
    lastSearchTermRef.current = initialSearch;
  }, [initialSearch]);

  // Bump the cart icon whenever an item is successfully added to cart, anywhere on the page
  useEffect(() => {
    const onBump = () => {
      setCartBump(true);
      if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current);
      bumpTimerRef.current = window.setTimeout(() => setCartBump(false), 500);
    };
    window.addEventListener('cart:bump', onBump);
    return () => {
      window.removeEventListener('cart:bump', onBump);
      if (bumpTimerRef.current) window.clearTimeout(bumpTimerRef.current);
    };
  }, []);

  // Authentication-aware address loading: only fetch for authenticated users
  useEffect(() => {
    const controller = new AbortController();
    if (username && username !== 'Guest') {
      getAddresses({ signal: controller.signal })
        .then(data => {
          if (controller.signal.aborted) return;
          if (Array.isArray(data) && data.length > 0) {
            const defaultAddress = data.find(addr => addr.isDefault || addr.default) || data[0];
            if (defaultAddress && defaultAddress.zipCode) {
              setPincode(defaultAddress.zipCode);
            }
          }
        })
        .catch(err => {
          if (err.name !== 'AbortError' && !controller.signal.aborted) {
            console.error("Error fetching user address:", err);
          }
        });
    } else {
      setPincode("423651");
    }
    return () => controller.abort();
  }, [username]);

  // Close suggestions when clicking outside either desktop or mobile search box
  useEffect(() => {
    const onClickOutside = (e) => {
      const inDesktop = desktopBoxRef.current?.contains(e.target);
      const inMobile = mobileBoxRef.current?.contains(e.target);
      if (!inDesktop && !inMobile) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Cleanup pending abort controllers and timers on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  const fetchSuggestions = useCallback((value) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setSuggestLoading(false);
      return;
    }

    // Open the panel immediately in a loading state so the user gets feedback
    // right away instead of waiting for the debounce + network round trip.
    setShowSuggestions(true);
    setSuggestLoading(true);

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      try {
        const data = await getProductSuggestions(trimmed, { signal: controller.signal });
        setSuggestions(data?.suggestions || []);
        setSuggestQuery(trimmed);
        setSuggestLoading(false);
      } catch (err) {
        if (err.name !== 'AbortError' && !controller.signal.aborted) {
          console.error('Suggestion fetch failed', err);
          setSuggestions([]);
          setSuggestQuery(trimmed);
          setSuggestLoading(false);
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    }, 220);
  }, []);

  const applySearch = useCallback((value) => {
    const term = (value ?? query).trim();
    setQuery(term);
    setShowSuggestions(false);
    setSuggestLoading(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortControllerRef.current) abortControllerRef.current.abort();

    // Prevent duplicate consecutive searches with the exact same query
    if (lastSearchTermRef.current === term && onSearch) {
      return;
    }
    lastSearchTermRef.current = term;

    if (onSearch) {
      onSearch(term);
    } else {
      navigate(`/?search=${encodeURIComponent(term)}`);
    }
  }, [query, onSearch, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    applySearch(query);
  };

  const handleCartClick = () => {
    if (!username || username === 'Guest') {
      toast.info("Sign in to view your cart.");
      navigate('/login');
    } else {
      navigate('/cart');
    }
  };

  const suggestionList = showSuggestions && (
    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-surface border border-border rounded-xl shadow-lg overflow-x-hidden max-h-80 overflow-y-auto overscroll-contain">
      {suggestLoading ? (
        <div className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
          Searching…
        </div>
      ) : suggestions.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1.5 px-3 py-6 text-center">
          <PackageSearch className="h-6 w-6 text-ink-muted/50" strokeWidth={1.5} />
          <p className="text-sm font-semibold text-ink">No products found</p>
          <p className="text-xs text-ink-muted">Try a different search term{suggestQuery ? ` for "${suggestQuery}"` : ''}</p>
        </div>
      ) : (
        <ul>
          {suggestions.map((item) => (
            <li key={item.product_id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setShowSuggestions(false);
                  navigate(`/product/${item.product_id}`);
                }}
                className="w-full text-left px-3 py-2.5 hover:bg-muted-bg flex items-center gap-3 cursor-pointer"
              >
                <img
                  src={getProductImage(item)}
                  alt=""
                  width="40"
                  height="40"
                  className="h-10 w-10 rounded-lg object-contain bg-muted-bg shrink-0 border border-border p-0.5"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = IMAGE_FALLBACK; }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink truncate">{item.name}</p>
                  <p className="text-xs text-ink-muted truncate">
                    {item.brand || item.category || item.description}
                  </p>
                </div>
                {item.price != null && (
                  <span className="text-sm font-bold text-ink shrink-0">{formatPrice(item.price)}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-50 bg-surface border-b border-border">
      <div className="hidden sm:block bg-ink text-white/80 text-xs">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="text-amber-400 font-bold">⚡ Special Offer:</span> Free Express Delivery on orders above {formatPrice(FREE_DELIVERY_THRESHOLD)} • 100% Genuine Guaranteed
          </span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3 w-3 text-brand-muted" strokeWidth={2} />
              Deliver to <span className="text-white font-medium">{pincode}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3">
        <div className="flex items-center gap-4 md:gap-6">
          <Logo />

          <form onSubmit={handleSearchSubmit} className="hidden sm:flex flex-1 max-w-2xl" ref={desktopBoxRef}>
            <div className="relative flex w-full rounded-xl border border-border focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15 transition-all">
              <input
                type="text"
                aria-label="Search for products, brands and more"
                placeholder="Search for products, brands and more…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  fetchSuggestions(e.target.value);
                }}
                onFocus={() => query.trim().length >= 2 && setShowSuggestions(true)}
                className="flex-1 bg-muted-bg px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none rounded-l-xl"
                autoComplete="off"
              />
              <button
                type="submit"
                className="bg-brand hover:bg-brand-hover text-white px-5 flex items-center gap-2 text-sm font-semibold transition-colors cursor-pointer rounded-r-xl"
              >
                <Search className="h-4 w-4" strokeWidth={2.5} />
                <span className="hidden md:inline">Search</span>
              </button>
              {suggestionList}
            </div>
          </form>

          <div className="flex items-center gap-1 sm:gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setShowMobileSearch(!showMobileSearch)}
              className="sm:hidden p-2.5 rounded-xl text-ink-muted hover:text-brand hover:bg-brand-light transition-colors cursor-pointer"
              aria-label="Search"
              aria-expanded={showMobileSearch}
            >
              <Search className="h-5 w-5" strokeWidth={2} />
            </button>

            {!username || username === 'Guest' ? (
              <button
                onClick={() => navigate('/login')}
                className="flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl hover:bg-muted-bg transition-colors cursor-pointer min-w-[52px]"
              >
                <User className="h-5 w-5 text-ink-muted" strokeWidth={2} />
                <span className="text-[10px] font-semibold text-ink">Sign In</span>
              </button>
            ) : (
              <ProfileDropdown username={username} />
            )}

            <button
              type="button"
              onClick={handleCartClick}
              aria-label={cartCount > 0 ? `Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}` : 'Cart'}
              className="flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl hover:bg-brand-light transition-colors cursor-pointer relative min-w-[52px]"
            >
              <motion.div
                className="relative"
                animate={cartBump ? { scale: [1, 1.3, 0.95, 1] } : {}}
                transition={{ duration: 0.45, ease: 'easeInOut' }}
              >
                <ShoppingCart className="h-5 w-5 text-ink-muted" strokeWidth={2} />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="absolute -top-2 -right-2.5 h-4 min-w-4 px-0.5 rounded-full bg-brand text-white text-[9px] font-bold flex items-center justify-center"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
              <span className="text-[10px] font-semibold text-ink">Cart</span>
            </button>
          </div>
        </div>

        {showMobileSearch && (
          <form onSubmit={handleSearchSubmit} className="mt-3 sm:hidden animate-fade-up relative" ref={mobileBoxRef}>
            <div className="flex rounded-xl overflow-hidden border border-border">
              <input
                type="text"
                aria-label="Search products"
                placeholder="Search products…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  fetchSuggestions(e.target.value);
                }}
                onFocus={() => query.trim().length >= 2 && setShowSuggestions(true)}
                className="flex-1 bg-muted-bg px-4 py-2.5 text-sm focus:outline-none"
                autoComplete="off"
              />
              <button type="submit" className="bg-brand text-white px-4 cursor-pointer">
                <Search className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>
            {suggestionList}
          </form>
        )}
      </div>
    </header>
  );
}
