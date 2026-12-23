import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';

export default function Logo({ size = 'default', variant = 'dark' }) {
  const isLarge = size === 'large';
  const isLight = variant === 'light';

  return (
    <Link
      to="/"
      aria-label="ShopKart home"
      className="flex items-center gap-2 select-none group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <div className={`flex items-center justify-center rounded-xl bg-brand text-white shadow-sm group-hover:bg-brand-hover transition-colors ${isLarge ? 'h-10 w-10' : 'h-8 w-8'}`}>
        <ShoppingCart className={isLarge ? 'h-5 w-5' : 'h-4 w-4'} strokeWidth={2.5} />
      </div>
      <span className={`font-extrabold tracking-tight leading-none ${isLarge ? 'text-2xl' : 'text-xl'}`}>
        <span className={isLight ? 'text-white' : 'text-ink'}>Shop</span>
        <span className="text-brand">Kart</span>
      </span>
    </Link>
  );
}
