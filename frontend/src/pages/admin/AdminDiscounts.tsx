import { useEffect, useMemo, useState } from 'react';
import { Percent, Calendar, Search, Tag, X, Save } from 'lucide-react';
import api from '../../api/axios';
import type { ProductDto, ProductListResponse } from '../../types/api';

const isActive = (p: ProductDto): boolean =>
  !!p.discountPercentage && p.discountPercentage > 0 && (!p.discountEndsAt || new Date(p.discountEndsAt) > new Date());

export default function AdminDiscounts() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [bulkPercent, setBulkPercent] = useState('');
  const [bulkEnd, setBulkEnd] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [editing, setEditing] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ percent: '' as number | string, end: '' });
  const [saving, setSaving] = useState(false);

  const load = () =>
    api.get<ProductListResponse>('/products?page=1&pageSize=500').then(({ data }) => setProducts(data.items)).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const m = p.name.toLowerCase().includes(search.toLowerCase());
      if (!m) return false;
      if (filter === 'active') return isActive(p);
      if (filter === 'none') return !isActive(p);
      if (filter === 'expired') return !!p.discountPercentage && p.discountPercentage > 0 && !!p.discountEndsAt && new Date(p.discountEndsAt) <= new Date();
      return true;
    });
  }, [products, search, filter]);

  const stats = useMemo(() => {
    const active = products.filter(isActive).length;
    const expired = products.filter((p) => !!p.discountPercentage && p.discountPercentage > 0 && !!p.discountEndsAt && new Date(p.discountEndsAt) <= new Date()).length;
    const totalSavings = products.filter(isActive).reduce((s, p) => s + (p.price * (p.discountPercentage ?? 0) / 100), 0);
    const avgDiscount = active ? products.filter(isActive).reduce((s, p) => s + (p.discountPercentage ?? 0), 0) / active : 0;
    return { active, expired, totalSavings, avgDiscount };
  }, [products]);

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };
  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((p) => p.id)));
  };

  const saveDiscount = async (product: ProductDto, percent: number | string, end: string) => {
    const payload = {
      name: product.name,
      description: product.description,
      price: product.price,
      costPrice: product.costPrice ?? null,
      stock: product.stock,
      imageUrl: product.imageUrl,
      categoryId: product.categoryId,
      isActive: product.isActive,
      discountPercentage: percent === '' || percent === null ? null : parseFloat(String(percent)),
      discountEndsAt: end ? new Date(end).toISOString() : null,
    };
    await api.put(`/products/${product.id}`, payload);
  };

  const applyBulk = async () => {
    if (selected.size === 0) { alert('Select at least one product.'); return; }
    if (!bulkPercent) { alert('Enter a discount percentage.'); return; }
    setSaving(true);
    try {
      for (const id of selected) {
        const p = products.find((x) => x.id === id);
        if (p) await saveDiscount(p, bulkPercent, bulkEnd);
      }
      setSelected(new Set()); setBulkPercent(''); setBulkEnd('');
      await load();
    } finally { setSaving(false); }
  };

  const clearBulk = async () => {
    if (selected.size === 0) { alert('Select at least one product.'); return; }
    if (!confirm(`Remove discount from ${selected.size} product(s)?`)) return;
    setSaving(true);
    try {
      for (const id of selected) {
        const p = products.find((x) => x.id === id);
        if (p) await saveDiscount(p, '', '');
      }
      setSelected(new Set());
      await load();
    } finally { setSaving(false); }
  };

  const openEdit = (p: ProductDto) => {
    setEditing(p.id);
    setEditForm({
      percent: p.discountPercentage ?? '',
      end: p.discountEndsAt ? p.discountEndsAt.substring(0, 10) : '',
    });
  };
  const saveEdit = async () => {
    const p = products.find((x) => x.id === editing);
    if (!p) return;
    setSaving(true);
    try {
      await saveDiscount(p, editForm.percent, editForm.end);
      setEditing(null);
      await load();
    } finally { setSaving(false); }
  };

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading discounts…</span></div>;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Discounts</h1>
          <p className="admin-subtitle">{stats.active} active · {stats.expired} expired</p>
        </div>
      </div>

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon purple"><Percent size={20} /></div>
          <div><div className="admin-stat-value">{stats.active}</div><div className="admin-stat-label">Active Discounts</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon orange"><Calendar size={20} /></div>
          <div><div className="admin-stat-value">{stats.expired}</div><div className="admin-stat-label">Expired</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon blue"><Tag size={20} /></div>
          <div><div className="admin-stat-value">{stats.avgDiscount.toFixed(0)}%</div><div className="admin-stat-label">Avg Discount</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon green"><Tag size={20} /></div>
          <div><div className="admin-stat-value">${stats.totalSavings.toFixed(2)}</div><div className="admin-stat-label">Total $ Off</div></div>
        </div>
      </div>

      {/* Bulk actions */}
      <div className="bulk-bar">
        <div className="bulk-bar-title">
          Bulk Apply <span className="bulk-bar-count">{selected.size} selected</span>
        </div>
        <div className="bulk-bar-controls">
          <div className="bulk-input">
            <Percent size={14} />
            <input type="number" min="0" max="90" placeholder="Discount %" value={bulkPercent}
              onChange={(e) => setBulkPercent(e.target.value)} />
          </div>
          <div className="bulk-input">
            <Calendar size={14} />
            <input type="date" placeholder="Ends at" value={bulkEnd}
              onChange={(e) => setBulkEnd(e.target.value)} />
          </div>
          <button className="btn-primary" onClick={applyBulk} disabled={saving}>
            {saving ? 'Applying…' : 'Apply to Selected'}
          </button>
          <button className="btn-outline" onClick={clearBulk} disabled={saving}>Remove Discount</button>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search-bar" style={{ flex: 1, maxWidth: 360 }}>
          <Search size={16} className="admin-search-icon" />
          <input className="admin-search-input" placeholder="Search products…" value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="filter-tabs">
          {[
            { k: 'all', label: 'All' },
            { k: 'active', label: 'Active' },
            { k: 'expired', label: 'Expired' },
            { k: 'none', label: 'No Discount' },
          ].map((f) => (
            <button key={f.k} className={`filter-tab ${filter === f.k ? 'active' : ''}`} onClick={() => setFilter(f.k)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>
                <input type="checkbox"
                  checked={filtered.length > 0 && selected.size === filtered.length}
                  onChange={toggleAll} />
              </th>
              <th>Product</th>
              <th>Original</th>
              <th>Discount</th>
              <th>Sale Price</th>
              <th>Ends</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)' }}>No products match.</td></tr>
            )}
            {filtered.map((p) => {
              const active = isActive(p);
              const isExpired = p.discountPercentage > 0 && p.discountEndsAt && new Date(p.discountEndsAt) <= new Date();
              const sale = active ? p.price * (1 - p.discountPercentage / 100) : p.price;
              return (
                <tr key={p.id}>
                  <td>
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} />
                  </td>
                  <td>
                    <div className="admin-product-cell">
                      {p.imageUrl
                        ? <img src={p.imageUrl} alt={p.name} className="admin-product-thumb" />
                        : <div className="admin-product-thumb-placeholder"><Tag size={14} /></div>}
                      <span className="admin-product-name">{p.name}</span>
                    </div>
                  </td>
                  <td className="admin-text-muted">${p.price.toFixed(2)}</td>
                  <td>
                    {editing === p.id ? (
                      <input type="number" min="0" max="90" value={editForm.percent}
                        onChange={(e) => setEditForm({ ...editForm, percent: e.target.value })}
                        className="inline-input" placeholder="%" />
                    ) : (
                      p.discountPercentage > 0
                        ? <span className="discount-pill">-{p.discountPercentage}%</span>
                        : <span className="admin-text-muted">—</span>
                    )}
                  </td>
                  <td className="admin-price">
                    {active ? <span style={{ color: '#ef4444' }}>${sale.toFixed(2)}</span> : `$${p.price.toFixed(2)}`}
                  </td>
                  <td className="admin-text-muted">
                    {editing === p.id ? (
                      <input type="date" value={editForm.end}
                        onChange={(e) => setEditForm({ ...editForm, end: e.target.value })}
                        className="inline-input" />
                    ) : p.discountEndsAt ? new Date(p.discountEndsAt).toLocaleDateString() : '—'}
                  </td>
                  <td>
                    {active && <span className="status-dot active">Active</span>}
                    {isExpired && <span className="status-dot inactive">Expired</span>}
                    {!active && !isExpired && <span className="admin-text-muted">—</span>}
                  </td>
                  <td>
                    {editing === p.id ? (
                      <div className="admin-actions">
                        <button className="admin-btn-icon" onClick={saveEdit} disabled={saving} title="Save">
                          <Save size={14} />
                        </button>
                        <button className="admin-btn-icon danger" onClick={() => setEditing(null)} title="Cancel">
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button className="btn-outline" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => openEdit(p)}>
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
