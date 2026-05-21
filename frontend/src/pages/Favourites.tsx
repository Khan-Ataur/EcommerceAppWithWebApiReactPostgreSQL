import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import type { ProductDto } from '../types/api';

export default function Favourites() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<number[]>('/favourites')
      .then(async ({ data: ids }) => {
        if (!ids.length) { setProducts([]); return; }
        const all = await Promise.all(ids.map((id) => api.get<ProductDto>(`/products/${id}`).then((r) => r.data).catch(() => null)));
        setProducts(all.filter(Boolean) as ProductDto[]);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading favourites…</span></div>;

  if (!products.length) {
    return (
      <div className="empty-state">
        <Heart size={56} />
        <h2>No favourites yet</h2>
        <p>Tap the heart icon on any product to save it here.</p>
        <Link to="/products" className="btn-primary">Browse Products</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">My Favourites</h1>
      <p style={{ color: 'var(--text-3)', fontSize: 14, marginTop: -20, marginBottom: 28 }}>
        {products.length} saved product{products.length !== 1 ? 's' : ''}
      </p>
      <div className="products-grid">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
}
