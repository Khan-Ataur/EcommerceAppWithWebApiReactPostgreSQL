import { useEffect, useState, FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import api from '../api/axios';
import ProductCard from '../components/ProductCard';
import type { CategoryDto, ProductDto, ProductListResponse } from '../types/api';

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searchVal, setSearchVal] = useState(searchParams.get('search') || '');

  const page       = parseInt(searchParams.get('page') || '1');
  const categoryId = searchParams.get('categoryId') || '';
  const search     = searchParams.get('search') || '';
  const pageSize   = 12;

  useEffect(() => {
    api.get<CategoryDto[]>('/categories').then(({ data }) => setCategories(data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (categoryId) params.append('categoryId', categoryId);
    if (search) params.append('search', search);
    api.get<ProductListResponse>(`/products?${params}`)
      .then(({ data }) => { setProducts(data.items); setTotal(data.totalCount); })
      .finally(() => setLoading(false));
  }, [page, categoryId, search]);

  const totalPages = Math.ceil(total / pageSize);

  const updateParam = (key: string, value: string | number | null | undefined) => {
    const p = new URLSearchParams(searchParams);
    if (value !== null && value !== undefined && value !== '') p.set(key, String(value));
    else p.delete(key);
    p.delete('page');
    setSearchParams(p);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    updateParam('search', searchVal);
  };

  const activeCat = categories.find((c) => String(c.id) === categoryId);

  return (
    <div>
      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <h1 className="page-title">{activeCat ? activeCat.name : 'All Products'}</h1>
        <div className="breadcrumb">
          <a href="/">Home</a>
          <span className="breadcrumb-sep">›</span>
          <span>Products</span>
          {activeCat && <><span className="breadcrumb-sep">›</span><span>{activeCat.name}</span></>}
        </div>
      </div>

      <div className="page-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <p className="sidebar-title"><SlidersHorizontal size={13} style={{display:'inline',marginRight:5}} />Filter</p>
          <div className="filter-list">
            <div
              className={`filter-item ${!categoryId ? 'active' : ''}`}
              onClick={() => updateParam('categoryId', '')}
            >
              <span>All Categories</span>
              <span className="filter-count">{total}</span>
            </div>
            {categories.map((c) => (
              <div
                key={c.id}
                className={`filter-item ${categoryId === String(c.id) ? 'active' : ''}`}
                onClick={() => updateParam('categoryId', c.id)}
              >
                <span>{c.name}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Main */}
        <main>
          <div className="products-toolbar">
            <form className="search-box" onSubmit={handleSearch} style={{ flex: 1, maxWidth: 400 }}>
              <Search size={16} />
              <input
                type="text"
                placeholder="Search products..."
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
              />
            </form>
            <span className="product-count">
              {loading ? 'Loading…' : `${total} product${total !== 1 ? 's' : ''} found`}
            </span>
          </div>

          {loading ? (
            <div className="loading"><div className="spinner" /><span>Loading products…</span></div>
          ) : (
            <>
              {products.length === 0 ? (
                <div className="empty-state">
                  <Search size={48} />
                  <h2>No products found</h2>
                  <p>Try adjusting your search or filter.</p>
                </div>
              ) : (
                <div className="products-grid">
                  {products.map((p) => <ProductCard key={p.id} product={p} />)}
                </div>
              )}
              {totalPages > 1 && (
                <div className="pagination">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      className={`page-btn ${page === p ? 'active' : ''}`}
                      onClick={() => { const sp = new URLSearchParams(searchParams); sp.set('page', String(p)); setSearchParams(sp); }}
                    >{p}</button>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
