import { useEffect, useRef, useState, useCallback, ReactNode, CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, ShieldCheck, RefreshCw, Headphones, Search, Flame, TrendingUp } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import type { CategoryDto, ProductDto, ProductListResponse } from '../types/api';

function RevealCard({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add('visible'); io.unobserve(el); } },
      { threshold: 0.06 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="reveal-card" style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}>
      {children}
    </div>
  );
}

const PAGE_SIZE = 12;

const CAT_META: Record<number, { emoji: string; label: string }> = {
  0: { emoji: '🛍️', label: 'All' },
  1: { emoji: '💻', label: 'Electronics' },
  2: { emoji: '👕', label: 'Clothing' },
  3: { emoji: '📚', label: 'Books' },
  4: { emoji: '🏠', label: 'Home & Kitchen' },
  5: { emoji: '⚽', label: 'Sports' },
};

const TRUST = [
  { icon: <Truck size={18} />, bg: '#eff6ff', color: '#2563eb', title: 'Free Shipping', sub: 'On orders over $50' },
  { icon: <ShieldCheck size={18} />, bg: '#f0fdf4', color: '#16a34a', title: 'Secure Payment', sub: '100% safe checkout' },
  { icon: <RefreshCw size={18} />, bg: '#fff7ed', color: '#ea580c', title: 'Easy Returns', sub: '30-day return policy' },
  { icon: <Headphones size={18} />, bg: '#fdf4ff', color: '#9333ea', title: '24/7 Support', sub: 'Always here for you' },
];

export default function Home() {
  const [topSellers, setTopSellers] = useState<ProductDto[]>([]);
  const [products, setProducts]     = useState<ProductDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [activeCat, setActiveCat]   = useState(0);
  const [search, setSearch]         = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage]             = useState(1);
  const [hasMore, setHasMore]       = useState(true);
  const [loading, setLoading]       = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const loaderRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Load categories + top sellers once
  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data));
    api.get('/products/top-selling?count=8').then(({ data }) => setTopSellers(data));
  }, []);

  // Debounce search input: wait 300ms after last keystroke before firing the API.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // Reset + load page 1 when filter/debounced search changes
  useEffect(() => {
    setPage(1);
    setProducts([]);
    setHasMore(true);
    setLoading(true);
    const params = new URLSearchParams({ page: '1', pageSize: String(PAGE_SIZE) });
    if (activeCat) params.set('categoryId', String(activeCat));
    if (debouncedSearch) params.set('search', debouncedSearch);
    api.get<ProductListResponse>(`/products?${params}`)
      .then(({ data }) => {
        setProducts(data.items);
        setHasMore(data.items.length === PAGE_SIZE && data.totalCount > PAGE_SIZE);
      })
      .finally(() => setLoading(false));
  }, [activeCat, debouncedSearch]);

  // Load next page
  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    const params = new URLSearchParams({ page: String(nextPage), pageSize: String(PAGE_SIZE) });
    if (activeCat) params.set('categoryId', String(activeCat));
    if (debouncedSearch) params.set('search', debouncedSearch);
    api.get<ProductListResponse>(`/products?${params}`)
      .then(({ data }) => {
        setProducts((prev) => [...prev, ...data.items]);
        setPage(nextPage);
        setHasMore(data.items.length === PAGE_SIZE);
      })
      .finally(() => setLoadingMore(false));
  }, [page, hasMore, loadingMore, activeCat, debouncedSearch]);

  // IntersectionObserver for infinite scroll
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observerRef.current.observe(loaderRef.current);
    return () => observerRef.current?.disconnect();
  }, [loadMore]);

  return (
    <div>
      {/* ── Category chips (top of page, compact) — hidden during search ────── */}
      {!search && (
        <div className="cat-chips cat-chips-top">
          {[{ id: 0, name: '', description: '' } as CategoryDto, ...categories].map((c) => {
            const meta = CAT_META[c.id] ?? { emoji: '🛍️', label: c.name };
            return (
              <button key={c.id} className={`cat-chip ${activeCat === c.id ? 'active' : ''}`}
                onClick={() => setActiveCat(c.id)}>
                <span>{meta.emoji}</span> {meta.label ?? c.name}
              </button>
            );
          })}
        </div>
      )}

      {/* ── Banner ──────────────────────────────────────────────────────────── */}
      <div className="home-banner">
        <div className="home-banner-inner">
          <div className="home-banner-text">
            <h1>Discover <span>Premium Products</span></h1>
          </div>
          <div className="home-banner-search">
            <Search size={16} className="banner-search-icon" />
            <input placeholder="Search products…" value={search}
              onChange={(e) => setSearch(e.target.value)} className="banner-search-input" />
            {search && <button className="banner-search-clear" onClick={() => setSearch('')}>✕</button>}
          </div>
          <div className="home-banner-actions">
            <Link to="/products" className="btn-primary" style={{ padding: '10px 22px' }}>
              Browse All <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      {/* ── Top Sellers ──────────────────────────────────────────────────────── */}
      {topSellers.length > 0 && !debouncedSearch && activeCat === 0 && (
        <section className="section" style={{ marginTop: 0 }}>
          <div className="section-header">
            <div>
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="topseller-badge"><Flame size={16} /></span> Top Sellers
              </h2>
              <p className="section-subtitle">Best-selling products this week</p>
            </div>
            <Link to="/products" className="btn-outline" style={{ fontSize: 13 }}>
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="products-grid">
            {topSellers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {/* ── Category chips (above product list) — hidden during search ──────── */}
      {!search && (
        <div className="cat-chips">
          {[{ id: 0, name: '', description: '' } as CategoryDto, ...categories].map((c) => {
            const meta = CAT_META[c.id] ?? { emoji: '🛍️', label: c.name };
            return (
              <button key={c.id} className={`cat-chip ${activeCat === c.id ? 'active' : ''}`}
                onClick={() => setActiveCat(c.id)}>
                <span>{meta.emoji}</span> {meta.label ?? c.name}
              </button>
            );
          })}
        </div>
      )}

      {/* ── All Products ─────────────────────────────────────────────────────── */}
      <section className="section" style={{ marginTop: 0 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="topseller-badge blue"><TrendingUp size={16} /></span>
              {debouncedSearch ? `Results for "${debouncedSearch}"` : activeCat === 0 ? 'All Products' : CAT_META[activeCat]?.label}
            </h2>
            <p className="section-subtitle">{products.length} product{products.length !== 1 ? 's' : ''} shown</p>
          </div>
        </div>

        {loading ? (
          <div className="loading" style={{ minHeight: 200 }}><div className="spinner" /></div>
        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-3)' }}>No products found.</div>
        ) : (
          <div className="products-grid">
            {products.map((p, i) => (
              <RevealCard key={p.id} delay={(i % 4) * 70}>
                <ProductCard product={p} />
              </RevealCard>
            ))}
          </div>
        )}

        {/* Infinite scroll trigger */}
        <div ref={loaderRef} style={{ height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 24 }}>
          {loadingMore && <div className="spinner" />}
          {!hasMore && products.length > 0 && (
            <p style={{ color: 'var(--text-4)', fontSize: 13 }}>You've seen all products</p>
          )}
        </div>
      </section>

      {/* ── Trust Bar ────────────────────────────────────────────────────────── */}
      <div className="trust-bar" style={{ marginBottom: 48 }}>
        {TRUST.map((t) => (
          <div key={t.title} className="trust-item">
            <div className="trust-icon" style={{ background: t.bg, color: t.color }}>{t.icon}</div>
            <div><div className="trust-title">{t.title}</div><div className="trust-sub">{t.sub}</div></div>
          </div>
        ))}
      </div>

      {/* ── Promo Banner ─────────────────────────────────────────────────────── */}
      <section style={{ marginBottom: 56 }}>
        <div className="promo-banner">
          <div>
            <div className="promo-eyebrow">Limited Time Offer</div>
            <h2 className="promo-title">Free Shipping on Your First Order</h2>
            <p className="promo-sub">Register now and enjoy free delivery — no minimum required.</p>
          </div>
          <Link to="/register" className="btn-primary" style={{ padding: '13px 28px', fontSize: 15, fontWeight: 700, flexShrink: 0 }}>
            Claim Offer <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}
