import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ShoppingBag, DollarSign, Search, UserCircle, Ban, CheckCircle } from 'lucide-react';
import api from '../../api/axios';
import type { CustomerDto } from '../../types/api';

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [actionId, setActionId] = useState<number | null>(null);

  const load = () =>
    api.get<CustomerDto[]>('/admin/customers').then(({ data }) => setCustomers(data)).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const handleBan = async (c: CustomerDto) => {
    if (!confirm(`${c.isBanned ? 'Unban' : 'Ban'} ${c.name}?`)) return;
    setActionId(c.id);
    try {
      await api.put(`/admin/customers/${c.id}/${c.isBanned ? 'unban' : 'ban'}`);
      setCustomers((prev) => prev.map((x) => x.id === c.id ? { ...x, isBanned: !x.isBanned } : x));
    } finally { setActionId(null); }
  };

  const filtered = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'all' || (filter === 'banned' ? c.isBanned : !c.isBanned);
    return matchesSearch && matchesFilter;
  });

  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0);
  const totalOrders  = customers.reduce((s, c) => s + c.orderCount, 0);
  const bannedCount  = customers.filter((c) => c.isBanned).length;

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading customers…</span></div>;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Customers</h1>
          <p className="admin-subtitle">{customers.length} registered · {bannedCount} banned</p>
        </div>
        <div className="admin-nav">
          <Link to="/admin/products" className="btn-outline">Products</Link>
          <Link to="/admin/orders" className="btn-outline">Orders</Link>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon purple"><Users size={20} /></div>
          <div><div className="admin-stat-value">{customers.length}</div><div className="admin-stat-label">Total Customers</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon blue"><ShoppingBag size={20} /></div>
          <div><div className="admin-stat-value">{totalOrders}</div><div className="admin-stat-label">Total Orders</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon green"><DollarSign size={20} /></div>
          <div><div className="admin-stat-value">${totalRevenue.toFixed(2)}</div><div className="admin-stat-label">Total Revenue</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon orange"><Ban size={20} /></div>
          <div><div className="admin-stat-value">{bannedCount}</div><div className="admin-stat-label">Banned Accounts</div></div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search-bar" style={{ flex: 1, maxWidth: 360 }}>
          <Search size={16} className="admin-search-icon" />
          <input className="admin-search-input" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="filter-tabs">
          {['all', 'active', 'banned'].map((f) => (
            <button key={f} className={`filter-tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>Customer</th><th>Email</th><th>Joined</th><th>Orders</th><th>Total Spent</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-3)' }}>No customers found.</td></tr>
            )}
            {filtered.map((c) => (
              <tr key={c.id} className={c.isBanned ? 'row-banned' : ''}>
                <td>
                  <div className="admin-customer-cell">
                    <div className={`admin-avatar ${c.isBanned ? 'banned' : ''}`}><UserCircle size={32} /></div>
                    <div>
                      <span className="admin-product-name">{c.name}</span>
                      {c.isBanned && <span className="banned-tag">Banned</span>}
                    </div>
                  </div>
                </td>
                <td className="admin-text-muted">{c.email}</td>
                <td className="admin-text-muted">{new Date(c.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                <td><span className="admin-badge">{c.orderCount} order{c.orderCount !== 1 ? 's' : ''}</span></td>
                <td className="admin-price">${c.totalSpent.toFixed(2)}</td>
                <td>
                  <span className={`status-dot ${c.isBanned ? 'inactive' : 'active'}`}>
                    {c.isBanned ? 'Banned' : 'Active'}
                  </span>
                </td>
                <td>
                  <button
                    className={`admin-btn-icon ${c.isBanned ? '' : 'danger'}`}
                    onClick={() => handleBan(c)}
                    disabled={actionId === c.id}
                    title={c.isBanned ? 'Unban customer' : 'Ban customer'}
                  >
                    {c.isBanned ? <CheckCircle size={14} /> : <Ban size={14} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
