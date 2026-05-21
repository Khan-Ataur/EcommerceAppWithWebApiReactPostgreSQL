import { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, Calendar,
  FileText, FileSpreadsheet, AlertCircle, BarChart3,
} from 'lucide-react';
import api from '../../api/axios';
import type { ProfitLossSummaryDto } from '../../types/api';

const todayISO = () => new Date().toISOString().substring(0, 10);
const daysAgoISO = (n: number) => {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().substring(0, 10);
};

const PRESETS = [
  { label: 'Today', from: todayISO(), to: todayISO() },
  { label: 'Last 7 days', from: daysAgoISO(6), to: todayISO() },
  { label: 'Last 30 days', from: daysAgoISO(29), to: todayISO() },
  { label: 'Last 90 days', from: daysAgoISO(89), to: todayISO() },
  { label: 'This year', from: `${new Date().getFullYear()}-01-01`, to: todayISO() },
];

export default function AdminReports() {
  const [from, setFrom] = useState(daysAgoISO(29));
  const [to, setTo] = useState(todayISO());
  const [groupBy, setGroupBy] = useState('day');
  const [data, setData] = useState<ProfitLossSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const load = () => {
    setLoading(true);
    api.get<ProfitLossSummaryDto>('/reports/profit-loss', { params: { from, to, groupBy } })
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [from, to, groupBy]);

  const maxRevenue = useMemo(() => {
    if (!data?.buckets?.length) return 1;
    return Math.max(...data.buckets.map((b) => b.revenue), 1);
  }, [data]);

  const formatPeriod = (period: string) => {
    if (groupBy === 'month') {
      const [y, m] = period.split('-');
      return new Date(parseInt(y), parseInt(m) - 1, 1)
        .toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }
    return new Date(period).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const exportPDF = async () => {
    if (!data) return;
    setExporting('pdf');
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();

      doc.setFillColor(99, 102, 241);
      doc.rect(0, 0, pageW, 32, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18); doc.setFont(undefined, 'bold');
      doc.text('ShopEasy — Profit & Loss Report', 14, 14);
      doc.setFontSize(9); doc.setFont(undefined, 'normal');
      doc.text(`${groupBy === 'month' ? 'Monthly' : 'Daily'} · ${from} → ${to}`, 14, 22);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

      let y = 42;
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(11); doc.setFont(undefined, 'bold');
      doc.text('Summary', 14, y); y += 6;
      doc.setFontSize(9); doc.setFont(undefined, 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text(`Revenue:  $${data.totalRevenue.toFixed(2)}`, 14, y); y += 5;
      doc.text(`Cost:     $${data.totalCost.toFixed(2)}`, 14, y); y += 5;
      doc.text(`Profit:   $${data.totalProfit.toFixed(2)}  (${data.averageMargin.toFixed(2)}% margin)`, 14, y); y += 5;
      doc.text(`Orders:   ${data.totalOrders}    Items sold: ${data.totalItemsSold}    Items missing cost: ${data.itemsMissingCost}`, 14, y); y += 8;

      autoTable(doc, {
        startY: y,
        head: [['Period', 'Orders', 'Items', 'Revenue', 'Cost', 'Profit', 'Margin']],
        body: data.buckets.map((b) => [
          formatPeriod(b.period),
          b.orderCount,
          b.itemsSold,
          `$${b.revenue.toFixed(2)}`,
          `$${b.cost.toFixed(2)}`,
          `$${b.profit.toFixed(2)}`,
          `${b.margin.toFixed(2)}%`,
        ]),
        foot: [[
          'Total', data.totalOrders, data.totalItemsSold,
          `$${data.totalRevenue.toFixed(2)}`,
          `$${data.totalCost.toFixed(2)}`,
          `$${data.totalProfit.toFixed(2)}`,
          `${data.averageMargin.toFixed(2)}%`,
        ]],
        margin: { left: 14, right: 14 },
        headStyles: { fillColor: [99, 102, 241], textColor: 255, fontSize: 9, fontStyle: 'bold' },
        bodyStyles: { fontSize: 9, textColor: [50, 50, 50] },
        footStyles: { fillColor: [241, 245, 249], fontSize: 9, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          1: { halign: 'center' }, 2: { halign: 'center' },
          3: { halign: 'right' }, 4: { halign: 'right' },
          5: { halign: 'right' }, 6: { halign: 'right' },
        },
      });

      doc.save(`shopeasy-pl-${from}-to-${to}.pdf`);
    } finally { setExporting(''); }
  };

  const exportExcel = async () => {
    if (!data) return;
    setExporting('excel');
    try {
      const XLSX = await import('xlsx');

      const summary = [
        ['Profit & Loss Report'],
        ['Group by', groupBy],
        ['From', from],
        ['To', to],
        ['Generated', new Date().toLocaleString()],
        [],
        ['Total Revenue', data.totalRevenue],
        ['Total Cost', data.totalCost],
        ['Total Profit', data.totalProfit],
        ['Average Margin (%)', data.averageMargin],
        ['Total Orders', data.totalOrders],
        ['Total Items Sold', data.totalItemsSold],
        ['Items Missing Cost', data.itemsMissingCost],
      ];
      const wsSummary = XLSX.utils.aoa_to_sheet(summary);
      wsSummary['!cols'] = [{ wch: 22 }, { wch: 20 }];

      const breakdown = data.buckets.map((b) => ({
        'Period': b.period,
        'Orders': b.orderCount,
        'Items Sold': b.itemsSold,
        'Items With Cost': b.itemsWithCost,
        'Revenue ($)': b.revenue,
        'Cost ($)': b.cost,
        'Profit ($)': b.profit,
        'Margin (%)': b.margin,
      }));
      const wsBreakdown = XLSX.utils.json_to_sheet(breakdown);
      wsBreakdown['!cols'] = [{ wch: 14 }, { wch: 9 }, { wch: 11 }, { wch: 14 }, { wch: 13 }, { wch: 12 }, { wch: 13 }, { wch: 12 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
      XLSX.utils.book_append_sheet(wb, wsBreakdown, groupBy === 'month' ? 'Monthly' : 'Daily');
      XLSX.writeFile(wb, `shopeasy-pl-${from}-to-${to}.xlsx`);
    } finally { setExporting(''); }
  };

  if (loading && !data) return <div className="loading"><div className="spinner" /><span>Loading report…</span></div>;
  if (!data) return null;

  const positive = data.totalProfit >= 0;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <h1 className="admin-title">Profit &amp; Loss</h1>
          <p className="admin-subtitle">
            {groupBy === 'month' ? 'Monthly' : 'Daily'} breakdown · {from} → {to}
          </p>
        </div>
        <div className="export-btn-group">
          <button className="export-btn" onClick={exportPDF} disabled={!!exporting || !data.buckets.length}>
            <FileText size={15} /> {exporting === 'pdf' ? 'Exporting…' : 'Export PDF'}
          </button>
          <button className="export-btn excel" onClick={exportExcel} disabled={!!exporting || !data.buckets.length}>
            <FileSpreadsheet size={15} /> {exporting === 'excel' ? 'Exporting…' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* ── Filter bar ─────────────────────────────────────────────── */}
      <div className="report-filter-bar">
        <div className="report-filter-group">
          <label className="report-filter-label">From</label>
          <input type="date" className="report-date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="report-filter-group">
          <label className="report-filter-label">To</label>
          <input type="date" className="report-date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="report-presets">
          {PRESETS.map((p) => (
            <button key={p.label} className="report-preset" onClick={() => { setFrom(p.from); setTo(p.to); }}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="report-groupby">
          <button className={`groupby-tab ${groupBy === 'day' ? 'active' : ''}`} onClick={() => setGroupBy('day')}>Daily</button>
          <button className={`groupby-tab ${groupBy === 'month' ? 'active' : ''}`} onClick={() => setGroupBy('month')}>Monthly</button>
        </div>
      </div>

      {/* ── KPIs ──────────────────────────────────────────────────── */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon blue"><DollarSign size={20} /></div>
          <div>
            <div className="admin-stat-value">${data.totalRevenue.toFixed(2)}</div>
            <div className="admin-stat-label">Revenue</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon orange"><Package size={20} /></div>
          <div>
            <div className="admin-stat-value">${data.totalCost.toFixed(2)}</div>
            <div className="admin-stat-label">Cost of Goods</div>
          </div>
        </div>
        <div className="admin-stat-card" style={{ borderLeft: `3px solid ${positive ? 'var(--success)' : 'var(--danger)'}` }}>
          <div className={`admin-stat-icon ${positive ? 'green' : 'orange'}`}>
            {positive ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
          </div>
          <div>
            <div className="admin-stat-value" style={{ color: positive ? 'var(--success)' : 'var(--danger)' }}>
              ${data.totalProfit.toFixed(2)}
            </div>
            <div className="admin-stat-label">Net Profit · {data.averageMargin.toFixed(1)}% margin</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon purple"><ShoppingCart size={20} /></div>
          <div>
            <div className="admin-stat-value">{data.totalOrders}</div>
            <div className="admin-stat-label">Orders · {data.totalItemsSold} items</div>
          </div>
        </div>
      </div>

      {/* Cost data warning */}
      {data.itemsMissingCost > 0 && (
        <div className="report-warning">
          <AlertCircle size={15} />
          <div>
            <strong>{data.itemsMissingCost} item{data.itemsMissingCost !== 1 ? 's' : ''}</strong> in this range had no cost recorded — profit is calculated only against the {data.totalItemsSold - data.itemsMissingCost} items with known costs.
            Set <em>Cost Price</em> on products to improve report accuracy.
          </div>
        </div>
      )}

      {/* ── Bar chart (CSS only) ──────────────────────────────────── */}
      {data.buckets.length > 0 && (
        <div className="report-card">
          <div className="report-card-header">
            <h3 className="report-card-title"><BarChart3 size={16} /> Revenue vs Profit</h3>
            <div className="report-legend">
              <span><i className="report-legend-dot revenue" /> Revenue</span>
              <span><i className="report-legend-dot profit" /> Profit</span>
            </div>
          </div>
          <div className="report-chart">
            {data.buckets.map((b) => {
              const revPct = (b.revenue / maxRevenue) * 100;
              const profitPct = b.revenue > 0 ? (Math.max(0, b.profit) / maxRevenue) * 100 : 0;
              return (
                <div key={b.period} className="report-bar-col" title={`${formatPeriod(b.period)}\nRevenue: $${b.revenue.toFixed(2)}\nProfit: $${b.profit.toFixed(2)}`}>
                  <div className="report-bar-stack">
                    <div className="report-bar revenue" style={{ height: `${revPct}%` }} />
                    <div className="report-bar profit" style={{ height: `${profitPct}%` }} />
                  </div>
                  <div className="report-bar-label">{formatPeriod(b.period)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Breakdown table ──────────────────────────────────────── */}
      <div className="report-card">
        <div className="report-card-header">
          <h3 className="report-card-title"><Calendar size={16} /> {groupBy === 'month' ? 'Monthly' : 'Daily'} Breakdown</h3>
        </div>
        <div className="admin-table-wrap" style={{ borderRadius: 0, border: 'none' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Period</th>
                <th style={{ textAlign: 'center' }}>Orders</th>
                <th style={{ textAlign: 'center' }}>Items</th>
                <th style={{ textAlign: 'right' }}>Revenue</th>
                <th style={{ textAlign: 'right' }}>Cost</th>
                <th style={{ textAlign: 'right' }}>Profit</th>
                <th style={{ textAlign: 'right' }}>Margin</th>
              </tr>
            </thead>
            <tbody>
              {data.buckets.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)' }}>No orders in this range.</td></tr>
              )}
              {data.buckets.map((b) => (
                <tr key={b.period}>
                  <td style={{ fontWeight: 600 }}>{formatPeriod(b.period)}</td>
                  <td style={{ textAlign: 'center' }}>{b.orderCount}</td>
                  <td style={{ textAlign: 'center' }}>{b.itemsSold}</td>
                  <td style={{ textAlign: 'right' }}>${b.revenue.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', color: 'var(--text-3)' }}>${b.cost.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: b.profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    ${b.profit.toFixed(2)}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{b.margin.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
            {data.buckets.length > 0 && (
              <tfoot>
                <tr style={{ background: 'var(--surface-2)' }}>
                  <td style={{ fontWeight: 800 }}>Total</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{data.totalOrders}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{data.totalItemsSold}</td>
                  <td style={{ textAlign: 'right', fontWeight: 800 }}>${data.totalRevenue.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 800 }}>${data.totalCost.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 800, color: positive ? 'var(--success)' : 'var(--danger)' }}>
                    ${data.totalProfit.toFixed(2)}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 800 }}>{data.averageMargin.toFixed(2)}%</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
