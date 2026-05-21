import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import api from '../api/axios';
import type { OrderDto } from '../types/api';

export default function Orders() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<OrderDto[]>('/orders/my').then(({ data }) => setOrders(data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading orders…</span></div>;

  if (orders.length === 0) {
    return (
      <div className="empty-state">
        <Package size={56} />
        <h2>No orders yet</h2>
        <p>Once you place an order, it will appear here.</p>
        <Link to="/products" className="btn-primary">Start Shopping</Link>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <h1 className="page-title">My Orders</h1>
      <div className="orders-list">
        {orders.map((order) => (
          <div key={order.id} className="order-card">
            <div className="order-card-header">
              <span className="order-id-text">Order #{order.id}</span>
              <span className={`status-pill status-${order.status}`}>
                {order.status}
              </span>
              <span className="order-date-text">{new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
            </div>
            <div className="order-items-preview">
              {order.items.map((item, i) => (
                <span key={i}>{item.productName} ×{item.quantity}</span>
              ))}
            </div>
            <div className="order-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span className="order-total-text">${order.totalAmount.toFixed(2)}</span>
                {order.payment && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    fontSize: 11.5, fontWeight: 700, padding: '3px 9px',
                    borderRadius: 999, background: 'var(--surface-2)', color: 'var(--text-2)',
                  }}>
                    {order.payment.method} · {order.payment.status}
                  </span>
                )}
              </div>
              <Link to={`/orders/${order.id}`} className="btn-outline" style={{ fontSize: 13, padding: '8px 18px' }}>
                View Details <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
