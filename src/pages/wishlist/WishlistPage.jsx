import React, { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { StoreLayout } from "@/components/layout/StoreLayout";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { IMAGE_FALLBACK } from "@/lib/placeholder";
import { formatPrice } from "@/lib/format";
import { getProductImage } from "@/lib/productImages";
import { useCartCount } from "@/hooks/useCartCount";
import { getWishlist, removeFromWishlist, moveWishlistToCart } from "@/api/wishlist";
import { request } from "@/api/client";

export default function WishlistPage() {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const navigate = useNavigate();
  const { cartCount } = useCartCount({ username });
  const toast = useToast();

  const fetchWishlist = useCallback(async (signal) => {
    setError(null);
    setLoading(true);
    try {
      const data = await getWishlist({ signal });
      if (signal?.aborted) return;
      const list = data || [];
      setWishlistItems(list);
      if (list.length > 0 && list[0].user?.username) {
        setUsername(list[0].user.username);
      } else {
        const me = await request("/api/users/me", { signal }).catch(() => null);
        if (!signal?.aborted && me?.username) {
          setUsername(me.username);
        }
      }
    } catch (err) {
      if (err.name === "AbortError" || signal?.aborted) return;
      setError(err.message || "Failed to fetch wishlist");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchWishlist(controller.signal);
    return () => controller.abort();
  }, [fetchWishlist]);

  const handleRemove = async (productId) => {
    if (pendingIds.has(productId)) return;
    setPendingIds((prev) => new Set(prev).add(productId));
    try {
      await removeFromWishlist(productId);
      setWishlistItems((prev) => prev.filter((item) => item.product.productId !== productId));
    } catch (err) {
      toast.error(err.message || "Failed to remove item");
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  const handleMoveToCart = async (productId) => {
    if (pendingIds.has(productId)) return;
    setPendingIds((prev) => new Set(prev).add(productId));
    try {
      await moveWishlistToCart(productId);
      setWishlistItems((prev) => prev.filter((item) => item.product.productId !== productId));
      window.dispatchEvent(new CustomEvent("cart:bump"));
      toast.success("Moved to cart.");
    } catch (err) {
      toast.error(err.message || "Failed to move item to cart");
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  };

  return (
    <StoreLayout cartCount={cartCount} username={username} mainClassName="flex-grow max-w-7xl mx-auto w-full py-10 px-4 md:px-8">
      <h1 className="text-3xl font-extrabold text-ink mb-6">Your wishlist</h1>
      {loading && (
        <div className="text-center py-10 text-ink-muted">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand mb-2"></div>
          <p>Loading your wishlist…</p>
        </div>
      )}
      {error && (
        <div role="alert" className="bg-red-50 text-red-600 border border-red-200 rounded-xl p-4 text-center mb-6 space-y-3">
          <p>{error}</p>
          <Button onClick={() => fetchWishlist()} variant="outline" size="sm">Retry</Button>
        </div>
      )}
      {!loading && !error && wishlistItems.length === 0 && (
        <div className="text-center py-20 text-ink-muted bg-surface rounded-2xl border border-border p-8">
          <svg className="w-16 h-16 mx-auto text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          <p className="text-lg font-semibold text-ink mb-2">Your wishlist is empty</p>
          <Button onClick={() => navigate("/")} variant="outline" size="sm">
            Discover Products
          </Button>
        </div>
      )}
      {!loading && !error && wishlistItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          <AnimatePresence initial={false}>
            {wishlistItems.map((item, index) => {
              const product = item.product;
              const isPending = pendingIds.has(product.productId);
              return (
                <motion.article
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.3, delay: Math.min(index, 8) * 0.04, ease: "easeOut" }}
                  className="group flex flex-col bg-surface rounded-2xl border border-border overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative text-left"
                >
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleRemove(product.productId)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 backdrop-blur-xs border border-gray-100 flex items-center justify-center text-slate-400 hover:text-red-500 hover:scale-110 shadow-sm z-10 transition-all cursor-pointer disabled:opacity-50"
                    title="Remove from wishlist"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>

                  <Link
                    to={`/product/${product.productId}`}
                    className="relative aspect-square bg-muted-bg/60 flex items-center justify-center overflow-hidden border-b border-border p-4"
                  >
                    <img
                      src={getProductImage(product)}
                      alt={product.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = IMAGE_FALLBACK; }}
                    />
                  </Link>

                  <div className="flex flex-col flex-1 p-4 gap-2">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-[10px] font-extrabold text-brand uppercase tracking-widest">
                        {product.brand || "Generic"}
                      </span>
                      {product.stock <= 0 && (
                        <span className="text-[10px] font-bold text-red-500 bg-red-50 border border-red-100 px-2 py-0.5 rounded-full">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/product/${product.productId}`}
                      className="text-sm font-bold text-ink line-clamp-2 leading-relaxed min-h-[40px] hover:text-brand transition-colors"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-ink-muted line-clamp-2 min-h-[32px]">{product.description || "No description available."}</p>

                    <div className="mt-auto pt-2 space-y-2">
                      <p className="text-xl font-black text-ink">{formatPrice(product.price)}</p>

                      <Button
                        onClick={() => handleMoveToCart(product.productId)}
                        disabled={product.stock <= 0 || isPending}
                        size="sm"
                        className="w-full gap-1.5 rounded-xl text-xs font-bold py-2 px-3 transition-transform active:scale-95 flex items-center justify-center"
                      >
                        {isPending ? "Moving…" : "Move to Cart"}
                      </Button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </StoreLayout>
  );
}
