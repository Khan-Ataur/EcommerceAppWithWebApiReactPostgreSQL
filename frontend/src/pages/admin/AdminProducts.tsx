import { useEffect, useRef, useState, FormEvent, ChangeEvent } from 'react';
import { Plus, Pencil, Trash2, X, Package, AlertCircle, Percent, Calendar, Upload, Image as ImageIcon, Star, ToggleLeft, ToggleRight } from 'lucide-react';
import api from '../../api/axios';
import { imageUrl, primaryImage } from '../../utils/images';
import type { CategoryDto, ProductDto, ProductImageDto, ProductListResponse } from '../../types/api';

interface ProductForm {
  name: string; description: string;
  price: number | string; costPrice: number | string;
  stock: number | string; categoryId: number | string;
  discountPercentage: number | string; discountEndsAt: string;
}

const EMPTY: ProductForm = {
  name: '', description: '', price: '', costPrice: '', stock: '',
  categoryId: '', discountPercentage: '', discountEndsAt: ''
};

export default function AdminProducts() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [editing, setEditing] = useState<number | null>(null);
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]); // for new products only
  const [uploading, setUploading] = useState(false);
  const [showDeactivate, setShowDeactivate] = useState<ProductDto | null>(null); // product being deactivated
  const [deactivateReason, setDeactivateReason] = useState('');
  const [filterActive, setFilterActive] = useState('all'); // all | active | inactive
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = () =>
    api.get<ProductListResponse>('/products?page=1&pageSize=500&includeInactive=true').then(({ data }) => setProducts(data.items));

  useEffect(() => {
    load();
    api.get<CategoryDto[]>('/categories').then(({ data }) => setCategories(data));
  }, []);

  const openAdd = () => {
    setForm(EMPTY); setEditing(null); setEditingProduct(null);
    setPendingFiles([]); setError(''); setShowForm(true);
  };
  const openEdit = (p: ProductDto) => {
    setForm({
      name: p.name, description: p.description, price: p.price,
      costPrice: p.costPrice ?? '',
      stock: p.stock, categoryId: p.categoryId,
      discountPercentage: p.discountPercentage ?? '',
      discountEndsAt: p.discountEndsAt ? p.discountEndsAt.substring(0, 10) : ''
    });
    setEditing(p.id);
    setEditingProduct(p);
    setPendingFiles([]);
    setError(''); setShowForm(true);
  };
  const closeForm = () => { setShowForm(false); setPendingFiles([]); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setSaving(true);
    const payload = {
      name: form.name, description: form.description,
      price: parseFloat(String(form.price)),
      costPrice: form.costPrice !== '' ? parseFloat(String(form.costPrice)) : null,
      stock: parseInt(String(form.stock)),
      imageUrl: editingProduct?.imageUrl || '',
      categoryId: parseInt(String(form.categoryId)),
      discountPercentage: form.discountPercentage !== '' ? parseFloat(String(form.discountPercentage)) : null,
      discountEndsAt: form.discountEndsAt ? new Date(form.discountEndsAt).toISOString() : null,
    };
    try {
      let productId: number | null = editing;
      if (editing) {
        await api.put(`/products/${editing}`, { ...payload, isActive: editingProduct?.isActive ?? true });
      } else {
        const { data } = await api.post<ProductDto>('/products', payload);
        productId = data.id;
      }

      // Upload pending files (new product flow)
      if (pendingFiles.length > 0 && productId) {
        const fd = new FormData();
        pendingFiles.forEach((f) => fd.append('files', f));
        await api.post(`/products/${productId}/images`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      closeForm(); load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save product.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this product? It will be marked inactive and hidden from customers.')) return;
    await api.delete(`/products/${id}`); load();
  };

  // Upload images for existing product (immediately)
  const handleUploadFiles = async (files: FileList | null) => {
    if (!editing || !files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('files', f));
      await api.post(`/products/${editing}/images`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Reload product detail
      const { data } = await api.get<ProductDto>(`/products/${editing}`);
      setEditingProduct(data);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    if (!editing || !confirm('Delete this image?')) return;
    await api.delete(`/products/${editing}/images/${imageId}`);
    const { data } = await api.get<ProductDto>(`/products/${editing}`);
    setEditingProduct(data);
    load();
  };

  const handleSetPrimary = async (imageId: number) => {
    if (!editing) return;
    await api.put(`/products/${editing}/images/${imageId}/primary`);
    const { data } = await api.get<ProductDto>(`/products/${editing}`);
    setEditingProduct(data);
    load();
  };

  // Pending-files for new product
  const handleNewProductFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    setPendingFiles((prev) => [...prev, ...files]);
    e.target.value = '';
  };
  const removePendingFile = (idx: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  // Toggle active/inactive
  const handleToggleActive = async (p: ProductDto) => {
    if (p.isActive) {
      // Deactivating — show reason modal
      setShowDeactivate(p);
      setDeactivateReason('');
    } else {
      // Reactivating — no reason needed
      await api.put(`/products/${p.id}/toggle-active`, { isActive: true, reason: null });
      load();
    }
  };

  const confirmDeactivate = async () => {
    if (!deactivateReason.trim()) { alert('Please enter a reason.'); return; }
    if (!showDeactivate) return;
    await api.put(`/products/${showDeactivate.id}/toggle-active`, {
      isActive: false,
      reason: deactivateReason.trim(),
    });
    setShowDeactivate(null); setDeactivateReason('');
    load();
  };

  const upd = (k: keyof ProductForm) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const isDiscountActive = (p: ProductDto) =>
    p.discountPercentage && p.discountPercentage > 0 && (!p.discountEndsAt || new Date(p.discountEndsAt) > new Date());

  const filtered = products.filter((p) =>
    filterActive === 'all' ? true : filterActive === 'active' ? p.isActive : !p.isActive
  );

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Products</h1>
          <p className="admin-subtitle">
            {products.length} total · {products.filter((p) => p.isActive).length} active · {products.filter((p) => !p.isActive).length} inactive
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div className="filter-tabs">
            {['all', 'active', 'inactive'].map((f) => (
              <button key={f} className={`filter-tab ${filterActive === f ? 'active' : ''}`} onClick={() => setFilterActive(f)}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <button className="btn-primary" onClick={openAdd}>
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Product</th><th>Category</th><th>Price</th>
              <th>Discount</th><th>Stock</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)' }}>No products.</td></tr>
            )}
            {filtered.map((p) => {
              const thumb = primaryImage(p);
              const imgCount = (p.images?.length ?? 0) || (p.imageUrl ? 1 : 0);
              return (
                <tr key={p.id} className={!p.isActive ? 'row-banned' : ''}>
                  <td>
                    <div className="admin-product-cell">
                      {thumb
                        ? <img src={thumb} alt={p.name} className="admin-product-thumb" />
                        : <div className="admin-product-thumb-placeholder"><Package size={16} /></div>}
                      <div>
                        <span className="admin-product-name">{p.name}</span>
                        {imgCount > 1 && <span className="admin-img-count"><ImageIcon size={10} /> {imgCount}</span>}
                        {!p.isActive && p.inactiveReason && (
                          <div className="admin-inactive-reason">Reason: {p.inactiveReason}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td><span className="admin-badge">{p.categoryName}</span></td>
                  <td className="admin-price">${p.price.toFixed(2)}</td>
                  <td>
                    {isDiscountActive(p)
                      ? <span className="discount-pill">{p.discountPercentage}% OFF</span>
                      : <span className="admin-text-muted">—</span>}
                  </td>
                  <td>
                    <span className={p.stock < 10 ? 'admin-stock-low' : 'admin-stock-ok'}>{p.stock}</span>
                  </td>
                  <td>
                    <span className={`status-dot ${p.isActive ? 'active' : 'inactive'}`}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-actions">
                      <button
                        className={`admin-btn-icon ${p.isActive ? '' : 'success'}`}
                        onClick={() => handleToggleActive(p)}
                        title={p.isActive ? 'Deactivate' : 'Reactivate'}
                      >
                        {p.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                      </button>
                      <button className="admin-btn-icon" onClick={() => openEdit(p)} title="Edit">
                        <Pencil size={14} />
                      </button>
                      <button className="admin-btn-icon danger" onClick={() => handleDelete(p.id)} title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Add / Edit Modal ────────────────────────────────────────────────── */}
      {showForm && (
        <div className="pmodal-overlay" onClick={(e) => e.target === e.currentTarget && closeForm()}>
          <div className="pmodal">
            <div className="pmodal-header">
              <div className="pmodal-header-left">
                <div className="pmodal-icon"><Package size={18} /></div>
                <div>
                  <h2 className="pmodal-title">{editing ? 'Edit Product' : 'Add New Product'}</h2>
                  <p className="pmodal-subtitle">{editing ? 'Update product details and manage images' : 'Fill in details — you can add images now or after creating'}</p>
                </div>
              </div>
              <button className="pmodal-close" onClick={closeForm}><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmit} className="pmodal-body">

              {/* ── Image management ───────────────────────────────────── */}
              <div className="pmodal-image-section">
                <div className="pmodal-section-label">
                  <ImageIcon size={13} /> Product Images {editing && editingProduct && `(${editingProduct.images?.length ?? 0})`}
                </div>

                {/* Existing images (edit mode) */}
                {editing && editingProduct?.images?.length > 0 && (
                  <div className="img-grid">
                    {editingProduct.images.map((img) => {
                      const isPrimary = editingProduct.imageUrl === img.url;
                      return (
                        <div key={img.id} className={`img-tile ${isPrimary ? 'primary' : ''}`}>
                          <img src={imageUrl(img.url)} alt="" />
                          {isPrimary && <span className="img-primary-badge"><Star size={10} /> Main</span>}
                          <div className="img-tile-actions">
                            {!isPrimary && (
                              <button type="button" className="img-tile-btn" onClick={() => handleSetPrimary(img.id)} title="Set as main">
                                <Star size={11} />
                              </button>
                            )}
                            <button type="button" className="img-tile-btn danger" onClick={() => handleDeleteImage(img.id)} title="Delete">
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Pending files (new product flow) */}
                {!editing && pendingFiles.length > 0 && (
                  <div className="img-grid">
                    {pendingFiles.map((f, i) => (
                      <div key={i} className="img-tile">
                        <img src={URL.createObjectURL(f)} alt="" />
                        <div className="img-tile-actions">
                          <button type="button" className="img-tile-btn danger" onClick={() => removePendingFile(i)}>
                            <X size={11} />
                          </button>
                        </div>
                        <div className="img-tile-name">{f.name}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload picker */}
                <div className="img-upload-zone">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={editing ? (e) => handleUploadFiles(e.target.files) : handleNewProductFileSelect}
                    style={{ display: 'none' }}
                    id="product-image-input"
                  />
                  <label htmlFor="product-image-input" className="img-upload-label">
                    <Upload size={18} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>
                        {uploading ? 'Uploading…' : 'Click to upload images'}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-3)' }}>JPG, PNG, WEBP, GIF · max 5MB each · multiple allowed</div>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pmodal-grid-2">
                <div className="form-group">
                  <label className="form-label">Product Name *</label>
                  <input className="form-input" value={form.name} onChange={upd('name')}
                    placeholder="e.g. iPhone 15 Pro" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select className="form-input" value={form.categoryId} onChange={upd('categoryId')} required>
                    <option value="">Select category…</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea className="form-input" value={form.description} onChange={upd('description')}
                  rows={3} placeholder="Describe the product features and benefits…" required />
              </div>

              <div className="pmodal-grid-2">
                <div className="form-group">
                  <label className="form-label">Sale Price ($) *</label>
                  <input className="form-input" type="number" step="0.01" min="0"
                    value={form.price} onChange={upd('price')} placeholder="0.00" required />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Cost Price ($) <span style={{ color: 'var(--text-4)', fontWeight: 500 }}>for P&amp;L</span>
                  </label>
                  <input className="form-input" type="number" step="0.01" min="0"
                    value={form.costPrice} onChange={upd('costPrice')} placeholder="0.00" />
                </div>
              </div>

              <div className="pmodal-grid-2">
                <div className="form-group">
                  <label className="form-label">Stock *</label>
                  <input className="form-input" type="number" min="0"
                    value={form.stock} onChange={upd('stock')} placeholder="0" required />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                  {form.price !== '' && form.costPrice !== '' && parseFloat(String(form.costPrice)) > 0 && (
                    <div className="margin-preview">
                      Margin: <b>{(((parseFloat(String(form.price)) - parseFloat(String(form.costPrice))) / parseFloat(String(form.price))) * 100).toFixed(1)}%</b>
                      &nbsp;·&nbsp; Profit/unit: <b>${(parseFloat(String(form.price)) - parseFloat(String(form.costPrice))).toFixed(2)}</b>
                    </div>
                  )}
                </div>
              </div>

              <div className="pmodal-discount-section">
                <div className="pmodal-discount-label">
                  <Percent size={13} /> Discount <span className="pmodal-optional">optional</span>
                </div>
                <div className="pmodal-grid-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      <Percent size={11} style={{ display: 'inline', marginRight: 3 }} />
                      Discount Percentage
                    </label>
                    <input className="form-input" type="number" step="0.01" min="0" max="100"
                      value={form.discountPercentage} onChange={upd('discountPercentage')}
                      placeholder="e.g. 20 for 20% off" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">
                      <Calendar size={11} style={{ display: 'inline', marginRight: 3 }} />
                      Discount Ends On
                    </label>
                    <input className="form-input" type="date"
                      value={form.discountEndsAt} onChange={upd('discountEndsAt')} />
                  </div>
                </div>
                {form.discountPercentage !== '' && parseFloat(String(form.discountPercentage)) > 0 && form.price !== '' && (
                  <div className="pmodal-discount-preview">
                    Original: <b>${parseFloat(String(form.price || 0)).toFixed(2)}</b>
                    &nbsp;→&nbsp;
                    Discounted: <b className="pmodal-discount-new">
                      ${(parseFloat(String(form.price || 0)) * (1 - parseFloat(String(form.discountPercentage || 0)) / 100)).toFixed(2)}
                    </b>
                    &nbsp;
                    <span className="discount-pill">{form.discountPercentage}% OFF</span>
                  </div>
                )}
              </div>

              {error && (
                <div className="form-error"><AlertCircle size={14} /> {error}</div>
              )}

              <div className="pmodal-footer">
                <button type="button" className="btn-outline" onClick={closeForm}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editing ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Deactivate reason modal ───────────────────────────────────────── */}
      {showDeactivate && (
        <div className="pmodal-overlay" onClick={(e) => e.target === e.currentTarget && setShowDeactivate(null)}>
          <div className="pmodal" style={{ maxWidth: 480 }}>
            <div className="pmodal-header">
              <div className="pmodal-header-left">
                <div className="pmodal-icon" style={{ background: '#fef2f2', color: '#ef4444' }}>
                  <ToggleLeft size={18} />
                </div>
                <div>
                  <h2 className="pmodal-title">Deactivate Product</h2>
                  <p className="pmodal-subtitle">{showDeactivate.name}</p>
                </div>
              </div>
              <button className="pmodal-close" onClick={() => setShowDeactivate(null)}><X size={18} /></button>
            </div>
            <div className="pmodal-body">
              <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 16 }}>
                The product will be hidden from customers but kept in the database. Please provide a reason.
              </p>
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea className="form-input" rows={3}
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  placeholder="e.g. Out of stock for an extended period, supplier issues, recalled, etc." />
              </div>
              <div className="pmodal-footer">
                <button type="button" className="btn-outline" onClick={() => setShowDeactivate(null)}>Cancel</button>
                <button type="button" className="btn-primary" onClick={confirmDeactivate}
                  style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)' }}>
                  Deactivate Product
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
