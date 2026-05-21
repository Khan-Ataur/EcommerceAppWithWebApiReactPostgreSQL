import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ShoppingCart, Users, DollarSign, TrendingUp, Percent, ArrowRight, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import type { CustomerDto, OrderDto, ProductDto, ProductListResponse } from '../../types/api';

const STATUS_COLORS: Record<string, string> = {
  Pending: '#f59e0b', Processing: '#3b82f6',
  Shipped: '#8b5cf6', Delivered: '#10b981', Cancelled: '#ef4444',
};

export default function AdminDashboard() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [topSellers, setTopSellers] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<ProductListResponse>('/products?page=1&pageSize=500').then(({ data }) => setProducts(data.items)),
      api.get<OrderDto[]>('/orders').then(({ data }) => setOrders(data)),
      api.get<CustomerDto[]>('/admin/customers').then(({ data }) => setCustomers(data)),
      api.get<ProductDto[]>('/products/top-selling?count=5').then(({ data }) => setTopSellers(data)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading dashboard…</span></div>;

  const revenue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.totalAmount, 0);
  const pending = orders.filter((o) => o.status === 'Pending').length;
  const lowStock = products.filter((p) => p.stock < 10).length;
  const onSale = products.filter((p) => p.discountPercentage && p.discountPercentage > 0 && (!p.discountEndsAt || new Date(p.discountEndsAt) > new Date())).length;
  const recent = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6);

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Dashboard</h1>
          <p className="admin-subtitle">Welcome back — here's what's happening at ShopEasy</p>
        </div>
      </div>

      <div className="admin-stats-grid">
        <Link to="/admin/products" className="admin-stat-card linkable">
          <div className="admin-stat-icon purple"><Package size={20} /></div>
          <div>
            <div className="admin-stat-value">{products.length}</div>
            <div className="admin-stat-label">Products</div>
          </div>
        </Link>
        <Link to="/admin/orders" className="admin-stat-card linkable">
          <div className="admin-stat-icon blue"><ShoppingCart size={20} /></div>
          <div>
            <div className="admin-stat-value">{orders.length}</div>
            <div className="admin-stat-label">Total Orders</div>
          </div>
        </Link>
        <div className="admin-stat-card">
          <div className="admin-stat-icon green"><DollarSign size={20} /></div>
          <div>
            <div className="admin-stat-value">${revenue.toFixed(2)}</div>
            <div className="admin-stat-label">Revenue</div>
          </div>
        </div>
        <Link to="/admin/customers" className="admin-stat-card linkable">
          <div className="admin-stat-icon orange"><Users size={20} /></div>
          <div>
            <div className="admin-stat-value">{customers.length}</div>
            <div className="admin-stat-label">Customers</div>
          </div>
        </Link>
      </div>

      <div className="admin-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="admin-stat-card alert">
          <div className="admin-stat-icon orange"><AlertCircle size={20} /></div>
          <div>
            <div className="admin-stat-value">{pending}</div>
            <div className="admin-stat-label">Pending Orders</div>
          </div>
        </div>
        <Link to="/admin/products" className="admin-stat-card linkable alert">
          <div className="admin-stat-icon orange"><Package size={20} /></div>
          <div>
            <div className="admin-stat-value">{lowStock}</div>
            <div className="admin-stat-label">Low Stock (&lt;10)</div>
          </div>
        </Link>
        <Link to="/admin/discounts" className="admin-stat-card linkable">
          <div className="admin-stat-icon purple"><Percent size={20} /></div>
          <div>
            <div className="admin-stat-value">{onSale}</div>
            <div className="admin-stat-label">Active Discounts</div>
          </div>
        </Link>
      </div>

      <div className="admin-grid-2">
        <section className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title"><TrendingUp size={16} /> Top Sellers</h3>
            <Link to="/admin/products" className="admin-card-link">All <ArrowRight size={13} /></Link>
          </div>
          {topSellers.length === 0 ? (
            <p style={{ padding: 20, color: 'var(--text-3)', fontSize: 13 }}>No sales data yet.</p>
          ) : (
            <ul className="admin-mini-list">
              {topSellers.map((p, i) => (
                <li key={p.id}>
                  <span className="admin-rank">#{i + 1}</span>
                  {p.imageUrl
                    ? <img src={p.imageUrl} alt={p.name} className="admin-product-thumb" />
                    : <div className="admin-product-thumb-placeholder"><Package size={14} /></div>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="admin-product-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)' }}>${p.price.toFixed(2)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title"><ShoppingCart size={16} /> Recent Orders</h3>
            <Link to="/admin/orders" className="admin-card-link">All <ArrowRight size={13} /></Link>
          </div>
          {recent.length === 0 ? (
            <p style={{ padding: 20, color: 'var(--text-3)', fontSize: 13 }}>No orders yet.</p>
          ) : (
            <ul className="admin-mini-list">
              {recent.map((o) => (
                <li key={o.id}>
                  <span className="admin-rank">#{o.id}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>${o.totalAmount.toFixed(2)}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
                      {new Date(o.createdAt).toLocaleDateString()} · {o.items.length} item{o.items.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <span className="admin-status-tag" style={{ background: `${STATUS_COLORS[o.status]}20`, color: STATUS_COLORS[o.status] }}>
                    {o.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
