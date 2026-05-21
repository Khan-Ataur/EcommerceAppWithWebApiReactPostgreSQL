import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Minus, Plus, CheckCircle, AlertCircle, XCircle, Heart, X, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useFavourites } from '../context/FavouritesContext';
import { allImages } from '../utils/images';
import type { ProductDto } from '../types/api';

const STARS = [1, 2, 3, 4, 5];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { isFavourite, toggleFavourite } = useFavourites();
  const [product, setProduct] = useState<ProductDto | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    api.get<ProductDto>(`/products/${id}`)
      .then(({ data }) => { setProduct(data); setActiveImg(0); })
      .catch(() => navigate('/products'));
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) { navigate('/login'); return; }
    setAdding(true);
    try {
      await addToCart(product.id, qty);
      showToast(`${product.name} added to cart!`, 'success');
      navigate('/cart');
    } catch {
      showToast('Failed to add to cart.', 'error');
    } finally { setAdding(false); }
  };

  const handleFavourite = async () => {
    if (!user) { navigate('/login'); return; }
    const wasFaved = isFavourite(product.id);
    await toggleFavourite(product.id);
    showToast(wasFaved ? 'Removed from favourites' : 'Saved to favourites!', wasFaved ? 'info' : 'success');
  };

  if (!product) return <div className="loading"><div className="spinner" /><span>Loading…</span></div>;

  const staticRating = (product.id % 2 === 0) ? 5 : 4;
  const stockStatus  = product.stock === 0 ? 'out' : product.stock < 5 ? 'low' : 'in';
  const stockText    = product.stock === 0 ? 'Out of Stock' : product.stock < 5 ? `Only ${product.stock} left!` : `${product.stock} in stock`;
  const StockIcon    = product.stock === 0 ? XCircle : product.stock < 5 ? AlertCircle : CheckCircle;
  const faved        = isFavourite(product.id);

  const discountActive = product.discountPercentage > 0 &&
    (!product.discountEndsAt || new Date(product.discountEndsAt) > new Date());
  const effectivePrice = discountActive
    ? product.price * (1 - product.discountPercentage / 100)
    : product.price;
  const gallery = allImages(product);
  const currentImg = gallery[activeImg] || 'https://placehold.co/600x600?text=No+Image';
  const goPrev = () => setActiveImg((i) => (i - 1 + gallery.length) % gallery.length);
  const goNext = () => setActiveImg((i) => (i + 1) % gallery.length);

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">›</span>
        <Link to="/products">Products</Link>
        <span className="breadcrumb-sep">›</span>
        <Link to={`/products?categoryId=${product.categoryId}`}>{product.categoryName}</Link>
        <span className="breadcrumb-sep">›</span>
        <span style={{ color: 'var(--text-2)' }}>{product.name}</span>
      </div>

      <div className="product-detail">

        {/* ── Image Showcase ─────────────────────────────────────────────── */}
        <div className="detail-img-section">
          <div className="detail-img-wrap showcase-wrap" onClick={() => setLightbox(true)}>
            <img src={currentImg} alt={product.name} />
            {discountActive && (
              <span className="showcase-discount-badge">-{product.discountPercentage}% OFF</span>
            )}
            {gallery.length > 1 && (
              <>
                <button className="showcase-nav prev" onClick={(e) => { e.stopPropagation(); goPrev(); }} aria-label="Previous image">
                  <ChevronLeft size={20} />
                </button>
                <button className="showcase-nav next" onClick={(e) => { e.stopPropagation(); goNext(); }} aria-label="Next image">
                  <ChevronRight size={20} />
                </button>
                <span className="showcase-img-counter">{activeImg + 1} / {gallery.length}</span>
              </>
            )}
            <div className="showcase-zoom-hint">
              <ZoomIn size={16} /> Click to zoom
            </div>
          </div>
          {gallery.length > 1 && (
            <div className="detail-thumb-strip">
              {gallery.map((src, i) => (
                <div key={i}
                  className={`detail-thumb ${i === activeImg ? 'active' : ''}`}
                  onClick={() => setActiveImg(i)}>
                  <img src={src} alt={`view ${i + 1}`} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Info ───────────────────────────────────────────────────────── */}
        <div>
          <span className="detail-cat">{product.categoryName}</span>
          <h1 className="detail-title">{product.name}</h1>

          <div className="detail-rating">
            {STARS.map((s) => (
              <span key={s} className="star" style={{ color: s <= staticRating ? '#fbbf24' : '#e2e8f0', fontSize: 20 }}>★</span>
            ))}
            <span className="detail-rating-count">({staticRating}.0) · 124 reviews</span>
          </div>

          {/* Price */}
          <div className="detail-price-row">
            <span className="detail-price">${effectivePrice.toFixed(2)}</span>
            {discountActive && (
              <>
                <span className="detail-price-original">${product.price.toFixed(2)}</span>
                <span className="detail-discount-badge">-{product.discountPercentage}% OFF</span>
              </>
            )}
          </div>
          {discountActive && product.discountEndsAt && (
            <p className="detail-discount-expiry">
              Offer ends {new Date(product.discountEndsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          )}

          <span className={`detail-stock ${stockStatus}`}>
            <StockIcon size={14} /> {stockText}
          </span>

          <hr className="detail-divider" />
          <p className="detail-desc">{product.description}</p>

          {product.stock > 0 && (
            <>
              <div className="qty-row">
                <span className="qty-label">Quantity</span>
                <div className="qty-control">
                  <button onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={16} /></button>
                  <span>{qty}</span>
                  <button onClick={() => setQty(Math.min(product.stock, qty + 1))}><Plus size={16} /></button>
                </div>
              </div>
              <div className="detail-actions">
                <button className="btn-primary full-width" style={{ padding: 14, fontSize: 15, fontWeight: 700 }} onClick={handleAddToCart} disabled={adding}>
                  <ShoppingCart size={18} />
                  {adding ? 'Adding…' : 'Add to Cart'}
                </button>
                <button className={`detail-fav-btn ${faved ? 'faved' : ''}`} onClick={handleFavourite} title={faved ? 'Remove from favourites' : 'Save to favourites'}>
                  <Heart size={18} />
                  {faved ? 'Saved' : 'Save'}
                </button>
              </div>
            </>
          )}

          <div className="detail-highlights">
            <p className="detail-highlights-title">What's included</p>
            <ul>
              {['Free shipping on orders over $50', 'Easy 30-day return policy', 'Secure SSL checkout', '24/7 customer support'].map((h) => (
                <li key={h}><CheckCircle size={14} style={{ color: 'var(--success)', flexShrink: 0 }} /> {h}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Lightbox ───────────────────────────────────────────────────────── */}
      {lightbox && (
        <div className="lightbox-overlay" onClick={() => setLightbox(false)}>
          <button className="lightbox-close" onClick={() => setLightbox(false)}><X size={22} /></button>
          {gallery.length > 1 && (
            <button className="lightbox-nav prev" onClick={(e) => { e.stopPropagation(); goPrev(); }}>
              <ChevronLeft size={28} />
            </button>
          )}
          <div className="lightbox-img-wrap" onClick={(e) => e.stopPropagation()}>
            <img src={currentImg} alt={product.name} />
          </div>
          {gallery.length > 1 && (
            <button className="lightbox-nav next" onClick={(e) => { e.stopPropagation(); goNext(); }}>
              <ChevronRight size={28} />
            </button>
          )}
          <p className="lightbox-caption">{product.name}{gallery.length > 1 && ` · ${activeImg + 1} of ${gallery.length}`}</p>
        </div>
      )}
    </div>
  );
}
