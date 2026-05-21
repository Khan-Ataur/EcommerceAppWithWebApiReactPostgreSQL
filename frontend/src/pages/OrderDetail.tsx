import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, Package, CreditCard } from 'lucide-react';
import api from '../api/axios';
import type { OrderDto } from '../types/api';

export default function OrderDetail() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState<OrderDto | null>(null);

  useEffect(() => {
    api.get<OrderDto>(`/orders/${id}`).then(({ data }) => setOrder(data));
  }, [id]);

  if (!order) return <div className="loading"><div className="spinner" /><span>Loading order…</span></div>;

  const tax = order.totalAmount * 0.08;

  return (
    <div className="order-detail-page">
      {searchParams.get('success') && (
        <div className="success-alert">
          <CheckCircle size={20} />
          <div>
            <div>Order placed successfully!</div>
            <div style={{ fontSize: 13, fontWeight: 400, marginTop: 2 }}>Thank you for your purchase. We'll notify you when it ships.</div>
          </div>
        </div>
      )}

      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">›</span>
        <Link to="/orders">My Orders</Link>
        <span className="breadcrumb-sep">›</span>
        <span>Order #{order.id}</span>
      </div>

      <h1 className="page-title" style={{ marginBottom: 8 }}>Order #{order.id}</h1>
      <div className="order-detail-meta">
        <span className={`status-pill status-${order.status}`}><Package size={12} /> {order.status}</span>
        <span style={{ fontSize: 13, color: 'var(--text-3)' }}>
          Placed on {new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: order.payment ? '1fr 1fr' : '1fr', gap: 16, marginBottom: 24 }}>
        <div className="shipping-card" style={{ marginBottom: 0 }}>
          <h3>Shipping Address</h3>
          <p style={{ fontSize: 14, color: 'var(--text-2)' }}>{order.shippingAddress}</p>
        </div>
        {order.payment && (
          <div className="shipping-card" style={{ marginBottom: 0 }}>
            <h3><CreditCard size={14} style={{ display: 'inline', marginRight: 6 }} />Payment</h3>
            <div style={{ fontSize: 14, color: 'var(--text-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div><b>{order.payment.method}</b> · <span style={{ color: order.payment.status === 'Completed' ? 'var(--success)' : order.payment.status === 'Failed' ? 'var(--danger)' : 'var(--warning)', fontWeight: 600 }}>{order.payment.status}</span></div>
              {order.payment.transactionId && <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'monospace' }}>TXN: {order.payment.transactionId}</div>}
              {order.payment.payerReference && <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Payer: {order.payment.payerReference}</div>}
            </div>
          </div>
        )}
      </div>

      <table className="order-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Unit Price</th>
            <th>Qty</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, i) => (
            <tr key={i}>
              <td style={{ fontWeight: 600, color: 'var(--text-1)' }}>{item.productName}</td>
              <td>${item.unitPrice.toFixed(2)}</td>
              <td>{item.quantity}</td>
              <td style={{ fontWeight: 700 }}>${item.subtotal.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3}>Subtotal</td>
            <td>${order.totalAmount.toFixed(2)}</td>
          </tr>
          <tr>
            <td colSpan={3} style={{ fontWeight: 400, color: 'var(--text-3)' }}>Tax (8%)</td>
            <td style={{ fontWeight: 400 }}>${tax.toFixed(2)}</td>
          </tr>
          <tr>
            <td colSpan={3}>Order Total</td>
            <td style={{ color: 'var(--primary)' }}>${(order.totalAmount + tax).toFixed(2)}</td>
          </tr>
        </tfoot>
      </table>

      <div style={{ marginTop: 24 }}>
        <Link to="/orders" className="btn-outline">← Back to Orders</Link>
      </div>
    </div>
  );
}
