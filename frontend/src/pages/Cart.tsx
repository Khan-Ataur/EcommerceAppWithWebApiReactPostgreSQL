import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { imageUrl } from '../utils/images';

export default function Cart() {
  const { cart, updateItem, removeItem } = useCart();
  const navigate = useNavigate();

  if (!cart || cart.items?.length === 0) {
    return (
      <div className="empty-state">
        <ShoppingBag size={56} />
        <h2>Your cart is empty</h2>
        <p>Looks like you haven't added anything yet.</p>
        <Link to="/products" className="btn-primary">Start Shopping</Link>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h1 className="page-title">Shopping Cart <span style={{ fontSize: 18, color: 'var(--text-3)', fontWeight: 500 }}>({cart.items.length} {cart.items.length === 1 ? 'item' : 'items'})</span></h1>

      <div className="cart-layout">
        {/* Items */}
        <div className="cart-items-list">
          {cart.items.map((item) => (
            <div key={item.id} className="cart-item">
              <img
                className="cart-item-img"
                src={imageUrl(item.imageUrl) || 'https://placehold.co/88x88?text=Img'}
                alt={item.productName}
              />
              <div className="cart-item-info">
                <div className="cart-item-name">{item.productName}</div>
                <div className="cart-item-price">${item.unitPrice.toFixed(2)} each</div>
              </div>
              <div className="qty-control">
                <button onClick={() => updateItem(item.id, item.quantity - 1)}><Minus size={14} /></button>
                <span>{item.quantity}</span>
                <button onClick={() => updateItem(item.id, item.quantity + 1)}><Plus size={14} /></button>
              </div>
              <div className="cart-item-subtotal">${item.subtotal.toFixed(2)}</div>
              <button className="cart-remove" onClick={() => removeItem(item.id)} title="Remove">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="cart-summary-box">
          <h2 className="summary-title">Order Summary</h2>
          <div className="summary-row">
            <span>Subtotal ({cart.items.reduce((s, i) => s + i.quantity, 0)} items)</span>
            <span>${cart.totalAmount.toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span className="free-badge">FREE</span>
          </div>
          <div className="summary-row">
            <span>Tax (estimated)</span>
            <span>${(cart.totalAmount * 0.08).toFixed(2)}</span>
          </div>
          <div className="summary-total">
            <strong>Total</strong>
            <strong>${(cart.totalAmount * 1.08).toFixed(2)}</strong>
          </div>
          <button
            className="btn-primary full-width"
            style={{ marginTop: 20, padding: 14, fontSize: 15, fontWeight: 700 }}
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout <ArrowRight size={18} />
          </button>
          <Link to="/products" className="btn-outline full-width" style={{ marginTop: 10, padding: 11 }}>
            Continue Shopping
          </Link>
          <p style={{ fontSize: 12, color: 'var(--text-4)', textAlign: 'center', marginTop: 14 }}>
            🔒 Secure checkout powered by SSL encryption
          </p>
        </div>
      </div>
    </div>
  );
}
