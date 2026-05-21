import { useEffect, useMemo, useState } from 'react';
import {
  FileText, FileSpreadsheet, Printer, Search, Eye, X,
  ShoppingCart, DollarSign, Clock, Package, MapPin, Calendar, Hash,
  User, Phone, Mail, CreditCard, Wallet,
} from 'lucide-react';
import api from '../../api/axios';
import type { OrderDto } from '../../types/api';

const PAY_COLORS: Record<string, { bg: string; color: string }> = {
  COD:    { bg: '#f0fdf4', color: '#16a34a' },
  Card:   { bg: '#eef2ff', color: '#4f46e5' },
  Bkash:  { bg: '#fdf2f8', color: '#e2136e' },
  Nagad:  { bg: '#fff7ed', color: '#ea580c' },
  Rocket: { bg: '#f5f3ff', color: '#7c3aed' },
};
const PAY_STATUS_COLORS: Record<string, string> = {
  Pending:   '#f59e0b',
  Completed: '#10b981',
  Failed:    '#ef4444',
  Refunded:  '#6b7280',
};

const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const STATUS_COLORS: Record<string, string> = {
  Pending: '#f59e0b', Processing: '#3b82f6',
  Shipped: '#8b5cf6', Delivered: '#10b981', Cancelled: '#ef4444',
};
const STATUS_BG: Record<string, string> = {
  Pending: '#fffbeb', Processing: '#eff6ff',
  Shipped: '#f5f3ff', Delivered: '#ecfdf5', Cancelled: '#fef2f2',
};

export default function AdminOrders() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [detailOrder, setDetailOrder] = useState<OrderDto | null>(null);

  const load = () =>
    api.get<OrderDto[]>('/orders').then(({ data }) => setOrders(data)).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const handleStatusChange = async (orderId: number, status: string) => {
    await api.put(`/orders/${orderId}/status`, { status });
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status } : o));
    if (detailOrder?.id === orderId) setDetailOrder({ ...detailOrder, status });
  };

  const stats = useMemo(() => {
    const revenue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.totalAmount, 0);
    const counts = STATUSES.reduce<Record<string, number>>((acc, s) => ({ ...acc, [s]: orders.filter((o) => o.status === s).length }), {});
    return { total: orders.length, revenue, pending: counts.Pending || 0, counts };
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return String(o.id).includes(q) ||
        o.shippingAddress.toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.customerEmail || '').toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q) ||
        (o.payment?.method || '').toLowerCase().includes(q) ||
        (o.payment?.transactionId || '').toLowerCase().includes(q) ||
        o.items.some((it) => it.productName.toLowerCase().includes(q));
    });
  }, [orders, statusFilter, search]);

  /* ── Bulk: All orders PDF ────────────────────────────────────────────── */
  const exportAllPDF = async () => {
    setExporting('pdf');
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();

      doc.setFillColor(99, 102, 241);
      doc.rect(0, 0, pageW, 28, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(16); doc.setFont(undefined, 'bold');
      doc.text('ShopEasy — Orders Report', 14, 12);
      doc.setFontSize(9); doc.setFont(undefined, 'normal');
      doc.text(`Generated: ${new Date().toLocaleString()}   |   Total: ${filtered.length} orders`, 14, 22);

      let y = 36;
      filtered.forEach((order, idx) => {
        if (y > 230) { doc.addPage(); y = 16; }
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(10, y, pageW - 20, 28, 2, 2, 'F');
        doc.setTextColor(15, 23, 42);
        doc.setFontSize(11); doc.setFont(undefined, 'bold');
        doc.text(`Order #${order.id}`, 15, y + 7);
        doc.setFontSize(8); doc.setFont(undefined, 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(`${new Date(order.createdAt).toLocaleDateString()}  ·  ${order.customerName || '—'}${order.customerPhone ? '  ·  ' + order.customerPhone : ''}`, 15, y + 14);
        doc.text(`Ship to: ${(order.shippingAddress || '').substring(0, 80)}`, 15, y + 20);

        const sc = { Pending: [245,158,11], Processing: [59,130,246], Shipped: [139,92,246], Delivered: [16,185,129], Cancelled: [239,68,68] };
        const [r, g, b] = sc[order.status] ?? [100,116,139];
        doc.setFillColor(r, g, b);
        doc.roundedRect(pageW - 46, y + 3, 32, 8, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8); doc.setFont(undefined, 'bold');
        doc.text(order.status, pageW - 30, y + 8.5, { align: 'center' });

        y += 32;
        autoTable(doc, {
          startY: y,
          head: [['Product', 'Unit Price', 'Qty', 'Subtotal']],
          body: order.items.map((item) => [item.productName, `$${item.unitPrice.toFixed(2)}`, item.quantity, `$${item.subtotal.toFixed(2)}`]),
          foot: [[
            { content: 'Order Total', colSpan: 3, styles: { halign: 'right', fontStyle: 'bold' } },
            { content: `$${order.totalAmount.toFixed(2)}`, styles: { fontStyle: 'bold', textColor: [99, 102, 241] } },
          ]],
          margin: { left: 10, right: 10 },
          headStyles: { fillColor: [99, 102, 241], textColor: 255, fontSize: 8, fontStyle: 'bold' },
          bodyStyles: { fontSize: 8, textColor: [50, 50, 50] },
          footStyles: { fillColor: [241, 245, 249], fontSize: 9 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: { 0: { cellWidth: 80 }, 1: { halign: 'right' }, 2: { halign: 'center' }, 3: { halign: 'right', fontStyle: 'bold' } },
        });
        y = (doc as any).lastAutoTable.finalY + 10;
        if (idx < filtered.length - 1) {
          doc.setDrawColor(226, 232, 240);
          doc.line(10, y, pageW - 10, y);
          y += 8;
        }
      });
      doc.save(`shopeasy-orders-${new Date().toISOString().split('T')[0]}.pdf`);
    } finally { setExporting(''); }
  };

  /* ── Bulk: All orders Excel ─────────────────────────────────────────── */
  const exportAllExcel = async () => {
    setExporting('excel');
    try {
      const XLSX = await import('xlsx');
      const summaryData = filtered.map((o) => ({
        'Order #': o.id,
        'Date': new Date(o.createdAt).toLocaleDateString(),
        'Customer': o.customerName || '—',
        'Email': o.customerEmail || '—',
        'Phone': o.customerPhone || '—',
        'Shipping Address': o.shippingAddress,
        'Payment Method': o.payment?.method || '—',
        'Payment Status': o.payment?.status || '—',
        'Total Items': o.items.length,
        'Total Amount ($)': parseFloat(o.totalAmount.toFixed(2)),
        'Order Status': o.status,
      }));
      const itemsData = [];
      filtered.forEach((o) => o.items.forEach((it) => itemsData.push({
        'Order #': o.id,
        'Order Date': new Date(o.createdAt).toLocaleDateString(),
        'Status': o.status,
        'Customer': o.customerName || '—',
        'Phone': o.customerPhone || '—',
        'Product Name': it.productName,
        'Unit Price ($)': parseFloat(it.unitPrice.toFixed(2)),
        'Quantity': it.quantity,
        'Subtotal ($)': parseFloat(it.subtotal.toFixed(2)),
        'Shipping Address': o.shippingAddress,
      })));
      const wsSummary = XLSX.utils.json_to_sheet(summaryData);
      wsSummary['!cols'] = [{ wch: 10 }, { wch: 14 }, { wch: 22 }, { wch: 28 }, { wch: 16 }, { wch: 40 }, { wch: 13 }, { wch: 16 }, { wch: 14 }];
      const wsItems = XLSX.utils.json_to_sheet(itemsData);
      wsItems['!cols'] = [{ wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 22 }, { wch: 16 }, { wch: 35 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 40 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Orders Summary');
      XLSX.utils.book_append_sheet(wb, wsItems, 'Order Items Detail');
      XLSX.writeFile(wb, `shopeasy-orders-${new Date().toISOString().split('T')[0]}.xlsx`);
    } finally { setExporting(''); }
  };

  /* ── Single-order PDF ───────────────────────────────────────────────── */
  const exportOrderPDF = async (order: OrderDto) => {
    setExporting(`pdf-${order.id}`);
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();

      doc.setFillColor(99, 102, 241);
      doc.rect(0, 0, pageW, 32, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18); doc.setFont(undefined, 'bold');
      doc.text('ShopEasy — Invoice', 14, 14);
      doc.setFontSize(10); doc.setFont(undefined, 'normal');
      doc.text(`Order #${order.id}`, 14, 22);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

      const sc = { Pending: [245,158,11], Processing: [59,130,246], Shipped: [139,92,246], Delivered: [16,185,129], Cancelled: [239,68,68] };
      const [r, g, b] = sc[order.status] ?? [100,116,139];
      doc.setFillColor(r, g, b);
      doc.roundedRect(pageW - 50, 10, 36, 9, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9); doc.setFont(undefined, 'bold');
      doc.text(order.status, pageW - 32, 16, { align: 'center' });

      let y = 44;
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(11); doc.setFont(undefined, 'bold');
      doc.text('Customer & Shipping', 14, y);
      y += 6;
      doc.setFontSize(9); doc.setFont(undefined, 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text(`Customer: ${order.customerName || '—'}`, 14, y);
      y += 5;
      if (order.customerEmail && order.customerEmail !== '—') { doc.text(`Email: ${order.customerEmail}`, 14, y); y += 5; }
      if (order.customerPhone) { doc.text(`Phone: ${order.customerPhone}`, 14, y); y += 5; }
      doc.text(`Order Date: ${new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 14, y);
      y += 5;
      doc.text(`Items: ${order.items.length}`, 14, y);
      y += 5;
      const addrLines = doc.splitTextToSize(`Shipping Address: ${order.shippingAddress}`, pageW - 28);
      doc.text(addrLines, 14, y);
      y += addrLines.length * 5 + 4;
      if (order.payment) {
        doc.text(`Payment: ${order.payment.method} (${order.payment.status})${order.payment.transactionId ? ' · TXN ' + order.payment.transactionId : ''}`, 14, y);
        y += 5;
      }

      autoTable(doc, {
        startY: y,
        head: [['#', 'Product', 'Unit Price', 'Qty', 'Subtotal']],
        body: order.items.map((it, i) => [i + 1, it.productName, `$${it.unitPrice.toFixed(2)}`, it.quantity, `$${it.subtotal.toFixed(2)}`]),
        foot: [[
          { content: 'Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold', fontSize: 11 } },
          { content: `$${order.totalAmount.toFixed(2)}`, styles: { fontStyle: 'bold', fontSize: 11, textColor: [99, 102, 241] } },
        ]],
        margin: { left: 14, right: 14 },
        headStyles: { fillColor: [99, 102, 241], textColor: 255, fontSize: 9, fontStyle: 'bold' },
        bodyStyles: { fontSize: 9, textColor: [50, 50, 50] },
        footStyles: { fillColor: [241, 245, 249], fontSize: 10 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          0: { cellWidth: 12, halign: 'center' },
          1: { cellWidth: 90 },
          2: { halign: 'right' }, 3: { halign: 'center' },
          4: { halign: 'right', fontStyle: 'bold' },
        },
      });

      const finalY = (doc as any).lastAutoTable.finalY + 12;
      doc.setFontSize(8); doc.setTextColor(120, 120, 120);
      doc.text('Thank you for shopping with ShopEasy!', pageW / 2, finalY, { align: 'center' });
      doc.save(`shopeasy-order-${order.id}.pdf`);
    } finally { setExporting(''); }
  };

  /* ── Single-order Excel ─────────────────────────────────────────────── */
  const exportOrderExcel = async (order: OrderDto) => {
    setExporting(`excel-${order.id}`);
    try {
      const XLSX = await import('xlsx');
      const summary = [
        ['Order #', order.id],
        ['Date', new Date(order.createdAt).toLocaleString()],
        ['Status', order.status],
        ['Customer Name', order.customerName || '—'],
        ['Customer Email', order.customerEmail || '—'],
        ['Customer Phone', order.customerPhone || '—'],
        ['Shipping Address', order.shippingAddress],
        ['Payment Method', order.payment?.method || '—'],
        ['Payment Status', order.payment?.status || '—'],
        ['Transaction ID', order.payment?.transactionId || '—'],
        ['Total Items', order.items.length],
        ['Total Amount ($)', parseFloat(order.totalAmount.toFixed(2))],
      ];
      const wsSummary = XLSX.utils.aoa_to_sheet(summary);
      wsSummary['!cols'] = [{ wch: 20 }, { wch: 50 }];
      const items: Record<string, string | number>[] = order.items.map((it, i) => ({
        '#': i + 1,
        'Product Name': it.productName,
        'Unit Price ($)': parseFloat(it.unitPrice.toFixed(2)),
        'Quantity': it.quantity,
        'Subtotal ($)': parseFloat(it.subtotal.toFixed(2)),
      }));
      items.push({ '#': '', 'Product Name': '', 'Unit Price ($)': '', 'Quantity': 'Total', 'Subtotal ($)': parseFloat(order.totalAmount.toFixed(2)) });
      const wsItems = XLSX.utils.json_to_sheet(items);
      wsItems['!cols'] = [{ wch: 5 }, { wch: 35 }, { wch: 14 }, { wch: 10 }, { wch: 14 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Order Info');
      XLSX.utils.book_append_sheet(wb, wsItems, 'Items');
      XLSX.writeFile(wb, `shopeasy-order-${order.id}.xlsx`);
    } finally { setExporting(''); }
  };

  /* ── Single-order Print ─────────────────────────────────────────────── */
  const printOrder = (order: OrderDto) => {
    const w = window.open('', '_blank', 'width=820,height=900');
    if (!w) return;
    const itemsHtml = order.items.map((it, i) => `
      <tr>
        <td style="text-align:center">${i + 1}</td>
        <td>${it.productName}</td>
        <td style="text-align:right">$${it.unitPrice.toFixed(2)}</td>
        <td style="text-align:center">${it.quantity}</td>
        <td style="text-align:right;font-weight:700">$${it.subtotal.toFixed(2)}</td>
      </tr>`).join('');
    w.document.write(`<!doctype html><html><head><title>Order #${order.id}</title>
      <style>
        body { font-family: -apple-system, Segoe UI, sans-serif; padding: 40px; color: #0f172a; }
        .head { background: linear-gradient(135deg,#6366f1,#4f46e5); color: #fff; padding: 22px 28px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .head h1 { font-size: 20px; margin: 0 0 4px; }
        .head p { margin: 0; font-size: 12px; opacity: 0.85; }
        .pill { background: rgba(255,255,255,0.2); padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; }
        .info { background: #f1f5f9; padding: 16px 20px; border-radius: 10px; margin-bottom: 20px; font-size: 13px; line-height: 1.7; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th { background: #6366f1; color: #fff; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
        td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
        tr:nth-child(even) td { background: #f8fafc; }
        tfoot td { background: #f1f5f9; font-weight: 700; font-size: 14px; padding: 14px 12px; border-bottom: none; }
        .total { color: #6366f1; }
        .foot-note { text-align: center; color: #94a3b8; font-size: 11px; margin-top: 32px; }
      </style></head><body>
      <div class="head">
        <div><h1>ShopEasy — Invoice</h1><p>Order #${order.id} · ${new Date(order.createdAt).toLocaleDateString()}</p></div>
        <div class="pill">${order.status}</div>
      </div>
      <div class="info">
        <strong>Customer:</strong> ${order.customerName || '—'}${order.customerEmail && order.customerEmail !== '—' ? ` &lt;${order.customerEmail}&gt;` : ''}<br>
        ${order.customerPhone ? `<strong>Phone:</strong> ${order.customerPhone}<br>` : ''}
        <strong>Shipping Address:</strong> ${order.shippingAddress}<br>
        ${order.payment ? `<strong>Payment:</strong> ${order.payment.method} (${order.payment.status})${order.payment.transactionId ? ' · TXN ' + order.payment.transactionId : ''}<br>` : ''}
        <strong>Items:</strong> ${order.items.length} &nbsp;·&nbsp;
        <strong>Generated:</strong> ${new Date().toLocaleString()}
      </div>
      <table>
        <thead><tr>
          <th style="width:40px;text-align:center">#</th>
          <th>Product</th>
          <th style="text-align:right;width:90px">Unit Price</th>
          <th style="text-align:center;width:60px">Qty</th>
          <th style="text-align:right;width:100px">Subtotal</th>
        </tr></thead>
        <tbody>${itemsHtml}</tbody>
        <tfoot><tr>
          <td colspan="4" style="text-align:right">Total</td>
          <td style="text-align:right" class="total">$${order.totalAmount.toFixed(2)}</td>
        </tr></tfoot>
      </table>
      <p class="foot-note">Thank you for shopping with ShopEasy!</p>
      <script>window.onload = () => { window.print(); }</script>
      </body></html>`);
    w.document.close();
  };

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading orders…</span></div>;

  return (
    <div className="admin-page">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Orders</h1>
          <p className="admin-subtitle">{stats.total} total orders · {filtered.length} shown</p>
        </div>
        <div className="export-btn-group">
          <button className="export-btn" onClick={exportAllPDF} disabled={!!exporting}>
            <FileText size={15} /> {exporting === 'pdf' ? 'Exporting…' : 'Export PDF'}
          </button>
          <button className="export-btn excel" onClick={exportAllExcel} disabled={!!exporting}>
            <FileSpreadsheet size={15} /> {exporting === 'excel' ? 'Exporting…' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* ── Stats ─────────────────────────────────────────────────────── */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon blue"><ShoppingCart size={20} /></div>
          <div><div className="admin-stat-value">{stats.total}</div><div className="admin-stat-label">Total Orders</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon green"><DollarSign size={20} /></div>
          <div><div className="admin-stat-value">${stats.revenue.toFixed(2)}</div><div className="admin-stat-label">Total Revenue</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon orange"><Clock size={20} /></div>
          <div><div className="admin-stat-value">{stats.pending}</div><div className="admin-stat-label">Pending</div></div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon purple"><Package size={20} /></div>
          <div><div className="admin-stat-value">{stats.counts.Delivered || 0}</div><div className="admin-stat-label">Delivered</div></div>
        </div>
      </div>

      {/* ── Filters ───────────────────────────────────────────────────── */}
      <div className="orders-toolbar">
        <div className="admin-search-bar" style={{ flex: 1, maxWidth: 360 }}>
          <Search size={16} className="admin-search-icon" />
          <input className="admin-search-input"
            placeholder="Search by order #, address, or product…"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="status-filter-pills">
          <button className={`status-pill ${statusFilter === 'All' ? 'active' : ''}`}
            onClick={() => setStatusFilter('All')}>
            All <span className="status-pill-count">{stats.total}</span>
          </button>
          {STATUSES.map((s) => (
            <button key={s}
              className={`status-pill ${statusFilter === s ? 'active' : ''}`}
              style={statusFilter === s ? { background: STATUS_COLORS[s], borderColor: STATUS_COLORS[s], color: '#fff' } : {}}
              onClick={() => setStatusFilter(s)}>
              <span className="status-pill-dot" style={{ background: STATUS_COLORS[s] }} />
              {s} <span className="status-pill-count">{stats.counts[s] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Orders Grid ───────────────────────────────────────────────── */}
      <div className="orders-grid">
        {filtered.length === 0 && (
          <div className="orders-empty">
            <ShoppingCart size={40} />
            <h3>No orders found</h3>
            <p>{search ? 'Try a different search term.' : 'Orders will appear here once customers place them.'}</p>
          </div>
        )}
        {filtered.map((o) => (
          <div key={o.id} className="order-card"
            style={{ borderLeftColor: STATUS_COLORS[o.status] }}>
            <div className="order-card-top">
              <div className="order-card-id">
                <Hash size={13} /> {o.id}
              </div>
              <div className="order-card-status-badge" style={{
                background: STATUS_BG[o.status], color: STATUS_COLORS[o.status]
              }}>
                <span className="status-pill-dot" style={{ background: STATUS_COLORS[o.status] }} />
                {o.status}
              </div>
            </div>

            {/* Customer info block */}
            <div className="order-card-customer">
              <div className="order-card-customer-name">
                <User size={13} /> {o.customerName || '—'}
              </div>
              {o.customerPhone && (
                <a href={`tel:${o.customerPhone}`} className="order-card-meta">
                  <Phone size={12} /> {o.customerPhone}
                </a>
              )}
              {o.customerEmail && o.customerEmail !== '—' && (
                <a href={`mailto:${o.customerEmail}`} className="order-card-meta order-card-email">
                  <Mail size={12} /> {o.customerEmail}
                </a>
              )}
            </div>

            <div className="order-card-body">
              <div className="order-card-meta">
                <Calendar size={13} />
                {new Date(o.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
              <div className="order-card-meta" title={o.shippingAddress}>
                <MapPin size={13} />
                <span className="order-card-addr">
                  {o.shippingAddress.length > 38 ? o.shippingAddress.substring(0, 38) + '…' : o.shippingAddress}
                </span>
              </div>
              <div className="order-card-meta">
                <Package size={13} />
                {o.items.length} item{o.items.length !== 1 ? 's' : ''}
              </div>
              {o.payment && (
                <div className="order-card-payment">
                  <span className="order-card-pay-method"
                    style={{ background: (PAY_COLORS[o.payment.method] || PAY_COLORS.COD).bg,
                             color: (PAY_COLORS[o.payment.method] || PAY_COLORS.COD).color }}>
                    <Wallet size={11} /> {o.payment.method}
                  </span>
                  <span className="order-card-pay-status"
                    style={{ color: PAY_STATUS_COLORS[o.payment.status] || 'var(--text-3)' }}>
                    <span className="status-pill-dot" style={{ background: PAY_STATUS_COLORS[o.payment.status] || 'var(--text-4)' }} />
                    {o.payment.status}
                  </span>
                </div>
              )}
            </div>

            <div className="order-card-footer">
              <div className="order-card-total">
                <span className="order-card-total-label">Total</span>
                <span className="order-card-total-value">${o.totalAmount.toFixed(2)}</span>
              </div>
              <select
                className="order-card-status-select"
                value={o.status}
                style={{ color: STATUS_COLORS[o.status], borderColor: STATUS_COLORS[o.status] }}
                onChange={(e) => handleStatusChange(o.id, e.target.value)}
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className="order-card-actions">
                <button className="order-card-view-btn" onClick={() => setDetailOrder(o)}>
                  <Eye size={13} /> Details
                </button>
                <button className="format-btn pdf" onClick={() => exportOrderPDF(o)}
                  disabled={!!exporting} title={`Download order #${o.id} as PDF`}>
                  <FileText size={12} />
                  <span>{exporting === `pdf-${o.id}` ? '…' : 'PDF'}</span>
                </button>
                <button className="format-btn xls" onClick={() => exportOrderExcel(o)}
                  disabled={!!exporting} title={`Download order #${o.id} as Excel`}>
                  <FileSpreadsheet size={12} />
                  <span>{exporting === `excel-${o.id}` ? '…' : 'XLS'}</span>
                </button>
                <button className="format-btn prn" onClick={() => printOrder(o)}
                  title={`Print order #${o.id}`}>
                  <Printer size={12} />
                  <span>Print</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Detail Modal ──────────────────────────────────────────────── */}
      {detailOrder && (
        <div className="pmodal-overlay" onClick={(e) => e.target === e.currentTarget && setDetailOrder(null)}>
          <div className="pmodal order-modal" onClick={(e) => e.stopPropagation()}>
            <div className="order-modal-header" style={{ background: `linear-gradient(135deg, ${STATUS_COLORS[detailOrder.status]}, ${STATUS_COLORS[detailOrder.status]}dd)` }}>
              <div>
                <div className="order-modal-eyebrow">Order Details</div>
                <h2 className="order-modal-title">Order #{detailOrder.id}</h2>
                <div className="order-modal-meta">
                  <span><Calendar size={13} /> {new Date(detailOrder.createdAt).toLocaleString()}</span>
                  <span><Package size={13} /> {detailOrder.items.length} items</span>
                </div>
              </div>
              <button className="pmodal-close" onClick={() => setDetailOrder(null)} style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
                <X size={18} />
              </button>
            </div>

            <div className="order-modal-body">
              <div className="order-modal-customer-block">
                <div className="order-modal-customer-avatar">
                  {(detailOrder.customerName || '?').charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="order-modal-customer-name">{detailOrder.customerName}</div>
                  <div className="order-modal-customer-meta">
                    {detailOrder.customerEmail && detailOrder.customerEmail !== '—' && (
                      <a href={`mailto:${detailOrder.customerEmail}`}><Mail size={12} /> {detailOrder.customerEmail}</a>
                    )}
                    {detailOrder.customerPhone && (
                      <a href={`tel:${detailOrder.customerPhone}`}><Phone size={12} /> {detailOrder.customerPhone}</a>
                    )}
                  </div>
                </div>
              </div>

              <div className="order-modal-info-grid">
                <div className="order-modal-info">
                  <div className="order-modal-info-label"><MapPin size={12} /> Shipping Address</div>
                  <div className="order-modal-info-value">{detailOrder.shippingAddress}</div>
                </div>
                <div className="order-modal-info">
                  <div className="order-modal-info-label"><Hash size={12} /> Status</div>
                  <select
                    className="order-card-status-select"
                    value={detailOrder.status}
                    style={{ color: STATUS_COLORS[detailOrder.status], borderColor: STATUS_COLORS[detailOrder.status], width: '100%' }}
                    onChange={(e) => handleStatusChange(detailOrder.id, e.target.value)}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              {detailOrder.payment && (
                <div className="order-modal-info" style={{ marginBottom: 22, background: (PAY_COLORS[detailOrder.payment.method] || PAY_COLORS.COD).bg }}>
                  <div className="order-modal-info-label" style={{ color: (PAY_COLORS[detailOrder.payment.method] || PAY_COLORS.COD).color }}>
                    <CreditCard size={12} /> Payment
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', fontSize: 13 }}>
                    <span style={{ fontWeight: 700, color: (PAY_COLORS[detailOrder.payment.method] || PAY_COLORS.COD).color }}>
                      {detailOrder.payment.method}
                    </span>
                    <span style={{ color: PAY_STATUS_COLORS[detailOrder.payment.status], fontWeight: 600 }}>
                      ● {detailOrder.payment.status}
                    </span>
                    {detailOrder.payment.transactionId && (
                      <span style={{ color: 'var(--text-3)', fontFamily: 'monospace', fontSize: 11 }}>
                        TXN: {detailOrder.payment.transactionId}
                      </span>
                    )}
                    {detailOrder.payment.payerReference && (
                      <span style={{ color: 'var(--text-3)', fontSize: 12 }}>
                        Payer: {detailOrder.payment.payerReference}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <h3 className="order-modal-section-title">Order Items</h3>
              <div className="order-items-table-wrap">
                <table className="order-items-table">
                  <thead>
                    <tr>
                      <th style={{ width: 36, textAlign: 'center' }}>#</th>
                      <th>Product</th>
                      <th style={{ textAlign: 'right' }}>Unit Price</th>
                      <th style={{ textAlign: 'center' }}>Qty</th>
                      <th style={{ textAlign: 'right' }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailOrder.items.map((it, i) => (
                      <tr key={i}>
                        <td style={{ textAlign: 'center', color: 'var(--text-3)', fontWeight: 600 }}>{i + 1}</td>
                        <td className="order-items-product">{it.productName}</td>
                        <td style={{ textAlign: 'right' }}>${it.unitPrice.toFixed(2)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="qty-badge">{it.quantity}</span>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-1)' }}>
                          ${it.subtotal.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'right', fontWeight: 700, fontSize: 14 }}>Order Total</td>
                      <td style={{ textAlign: 'right', fontWeight: 800, fontSize: 18, color: 'var(--primary)' }}>
                        ${detailOrder.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div className="order-modal-footer">
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Export this order:</div>
              <div className="export-btn-group">
                <button className="export-btn" onClick={() => exportOrderPDF(detailOrder)} disabled={!!exporting}>
                  <FileText size={14} /> {exporting === `pdf-${detailOrder.id}` ? 'Exporting…' : 'PDF'}
                </button>
                <button className="export-btn excel" onClick={() => exportOrderExcel(detailOrder)} disabled={!!exporting}>
                  <FileSpreadsheet size={14} /> {exporting === `excel-${detailOrder.id}` ? 'Exporting…' : 'Excel'}
                </button>
                <button className="export-btn print" onClick={() => printOrder(detailOrder)}>
                  <Printer size={14} /> Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
