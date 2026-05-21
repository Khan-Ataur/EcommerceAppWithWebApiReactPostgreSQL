import { MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Eye, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useFavourites } from '../context/FavouritesContext';
import { primaryImage } from '../utils/images';
import type { ProductDto } from '../types/api';

const STATIC_RATING = [1, 2, 3, 4, 5];

function StarRating({ rating = 4 }: { rating?: number }) {
  return (
    <div className="product-stars">
      {STATIC_RATING.map((s) => (
        <span key={s} className={`star ${s <= rating ? '' : 'empty'}`}>★</span>
      ))}
    </div>
  );
}

interface ProductCardProps {
  product: ProductDto;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { isFavourite, toggleFavourite } = useFavourites();
  const navigate = useNavigate();

  const staticRating = ((product.id % 2) === 0) ? 5 : 4;
  const faved = isFavourite(product.id);

  const discountActive = !!product.discountPercentage && product.discountPercentage > 0 &&
    (!product.discountEndsAt || new Date(product.discountEndsAt) > new Date());
  const effectivePrice = discountActive
    ? product.price * (1 - (product.discountPercentage ?? 0) / 100)
    : product.price;

  const handleAddToCart = async (e: MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    try {
      await addToCart(product.id, 1);
      showToast(`"${product.name}" added to cart!`, 'success');
    } catch {
      showToast('Failed to add to cart.', 'error');
    }
  };

  const handleFavourite = async (e: MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!user) { navigate('/login'); return; }
    await toggleFavourite(product.id);
    showToast(faved ? 'Removed from favourites' : 'Added to favourites!', faved ? 'info' : 'success');
  };

  const stockStatus = product.stock === 0 ? 'out' : product.stock < 5 ? 'low' : 'in';
  const stockLabel  = product.stock === 0 ? 'Out of Stock' : product.stock < 5 ? `Only ${product.stock} left` : 'In Stock';
  const isNew = product.id >= 14;

  return (
    <div className="product-card">
      <Link to={`/products/${product.id}`}>
        <div className="product-img-wrap">
          <img
            src={primaryImage(product) || 'https://placehold.co/400x300?text=No+Image'}
            alt={product.name}
            loading="lazy"
          />
          {discountActive && <span className="product-badge discount">-{product.discountPercentage}%</span>}
          {!discountActive && isNew && <span className="product-badge new">New</span>}
          {!discountActive && product.stock < 5 && product.stock > 0 && <span className="product-badge">Hot</span>}
          <button className={`fav-btn ${faved ? 'faved' : ''}`} onClick={handleFavourite} title={faved ? 'Remove from favourites' : 'Add to favourites'}>
            <Heart size={15} />
          </button>
          <div className="product-overlay">
            <span className="overlay-btn"><Eye size={15} /> Quick View</span>
          </div>
        </div>
      </Link>

      <div className="product-body">
        <span className="product-cat-badge">{product.categoryName}</span>
        <Link to={`/products/${product.id}`}>
          <h3 className="product-name">{product.name}</h3>
        </Link>
        <p className="product-desc">{product.description}</p>
        <StarRating rating={staticRating} />
        <div className="product-footer-row">
          <div className="product-price-wrap">
            <span className="product-price">${effectivePrice.toFixed(2)}</span>
            {discountActive && <span className="product-price-original">${product.price.toFixed(2)}</span>}
          </div>
          <span className={`product-stock-badge ${stockStatus}`}>{stockLabel}</span>
        </div>
        <button className="product-add-btn" onClick={handleAddToCart} disabled={product.stock === 0}>
          <ShoppingCart size={16} />
          {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
