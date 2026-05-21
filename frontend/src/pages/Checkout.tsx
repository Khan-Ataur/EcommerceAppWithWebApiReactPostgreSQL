import { useEffect, useState, FormEvent, ComponentType } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MapPin, Lock, AlertCircle, CheckCircle, Wallet, CreditCard, Smartphone, Truck, LucideProps } from 'lucide-react';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import type { OrderDto, PaymentMethodDto, ProfileDto } from '../types/api';

interface MethodVisual { icon: ComponentType<LucideProps>; color: string; bg: string; tagline?: string; }

// Visual config — keys MUST match backend gateway Method values
const METHOD_VISUAL: Record<string, MethodVisual> = {
  COD:    { icon: Truck,      color: '#16a34a', bg: '#f0fdf4', tagline: 'Pay when your order arrives' },
  Card:   { icon: CreditCard, color: '#6366f1', bg: '#eef2ff', tagline: 'Visa, Mastercard, Amex' },
  Bkash:  { icon: Smartphone, color: '#e2136e', bg: '#fdf2f8', tagline: 'Mobile financial service' },
  Nagad:  { icon: Smartphone, color: '#ea580c', bg: '#fff7ed', tagline: 'Mobile financial service' },
  Rocket: { icon: Smartphone, color: '#7c3aed', bg: '#f5f3ff', tagline: 'DBBL Mobile Banking' },
};

export default function Checkout() {
  const { cart, fetchCart } = useCart();
  const navigate = useNavigate();
  const [address, setAddress] = useState('');
  const [savedAddress, setSavedAddress] = useState('');
  const [useSaved, setUseSaved] = useState(true);

  // Payment
  const [methods, setMethods] = useState<PaymentMethodDto[]>([]);
  const [method, setMethod] = useState('COD');
  const [cardForm, setCardForm] = useState({ cardNumber: '', cardHolder: '', expiry: '', cvv: '' });
  const [mfsForm, setMfsForm] = useState({ phone: '', pin: '' });

  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<ProfileDto>('/profile').then(({ data }) => {
      if (data.address) {
        setSavedAddress(data.address);
        setAddress(data.address);
      }
      if (data.phone) setMfsForm((f) => ({ ...f, phone: data.phone! }));
    }).catch(() => {});
    api.get<PaymentMethodDto[]>('/payments/methods').then(({ data }) => setMethods(data)).catch(() => {});
  }, []);

  if (!cart || cart.items?.length === 0) {
    navigate('/cart');
    return null;
  }

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!address.trim()) { setError('Please enter a shipping address.'); return; }

    let paymentDetails: Record<string, string> = {};
    if (method === 'Card') {
      if (!cardForm.cardNumber || !cardForm.cardHolder) {
        setError('Please complete the card details.'); return;
      }
      paymentDetails = { ...cardForm };
    } else if (['Bkash', 'Nagad', 'Rocket'].includes(method)) {
      if (!mfsForm.phone || !mfsForm.pin) {
        setError(`Please enter your ${method} number and PIN.`); return;
      }
      paymentDetails = { ...mfsForm };
    }

    setPlacing(true);
    setError('');
    try {
      const { data } = await api.post<OrderDto>('/orders', {
        shippingAddress: address,
        paymentMethod: method,
        paymentDetails,
      });

      // Detect failed prepaid payment
      if (data.payment?.status === 'Failed' || data.status === 'Cancelled') {
        setError(`Payment failed: ${data.payment?.transactionId || 'Please try again or use a different method.'}`);
        return;
      }

      await fetchCart();
      navigate(`/orders/${data.id}?success=1`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  const tax = cart.totalAmount * 0.08;
  const grandTotal = cart.totalAmount + tax;
  const isMfs = ['Bkash', 'Nagad', 'Rocket'].includes(method);

  return (
    <div className="checkout-page">
      <h1 className="page-title">Checkout</h1>
      <div className="checkout-layout">
        <form className="checkout-card" onSubmit={handlePlaceOrder}>
          {/* ── Shipping ─────────────────────────────────────────── */}
          <h2><MapPin size={18} style={{ display: 'inline', marginRight: 8, color: 'var(--primary)' }} />Shipping Information</h2>

          {savedAddress && (
            <div className="checkout-saved-addr">
              <label className={`checkout-addr-option ${useSaved ? 'active' : ''}`}>
                <input type="radio" checked={useSaved} onChange={() => { setUseSaved(true); setAddress(savedAddress); }} />
                <div>
                  <div className="checkout-addr-option-label">
                    <CheckCircle size={13} /> Use saved address
                  </div>
                  <div className="checkout-addr-option-text">{savedAddress}</div>
                </div>
              </label>
              <label className={`checkout-addr-option ${!useSaved ? 'active' : ''}`}>
                <input type="radio" checked={!useSaved} onChange={() => { setUseSaved(false); setAddress(''); }} />
                <div className="checkout-addr-option-label">Ship to a different address</div>
              </label>
              <p style={{ fontSize: 11, color: 'var(--text-4)', marginTop: 4 }}>
                Tip: <Link to="/profile" style={{ color: 'var(--primary)' }}>Manage your saved address →</Link>
              </p>
            </div>
          )}

          {(!savedAddress || !useSaved) && (
            <div className="form-group">
              <label className="form-label">Full Shipping Address</label>
              <textarea className="form-input"
                placeholder="Street address, City, State, ZIP, Country..."
                value={address} onChange={(e) => setAddress(e.target.value)} rows={4} />
            </div>
          )}

          {/* ── Payment Method ────────────────────────────────────── */}
          <h2 style={{ marginTop: 28 }}>
            <Wallet size={18} style={{ display: 'inline', marginRight: 8, color: 'var(--primary)' }} />
            Payment Method
          </h2>

          <div className="pay-method-grid">
            {methods.map((m) => {
              const visual = METHOD_VISUAL[m.method] ?? { icon: Wallet, color: 'var(--primary)', bg: 'var(--primary-light)' };
              const Icon = visual.icon;
              const active = method === m.method;
              return (
                <button type="button" key={m.method}
                  className={`pay-method-tile ${active ? 'active' : ''}`}
                  onClick={() => setMethod(m.method)}>
                  <div className="pay-method-icon" style={{ background: visual.bg, color: visual.color }}>
                    <Icon size={18} />
                  </div>
                  <div className="pay-method-name">{m.displayName}</div>
                  {visual.tagline && <div className="pay-method-tagline">{visual.tagline}</div>}
                  {active && <div className="pay-method-check"><CheckCircle size={14} /></div>}
                </button>
              );
            })}
          </div>

          {/* Conditional payment forms */}
          {method === 'COD' && (
            <div className="pay-form-info">
              <Truck size={16} />
              <div>
                <strong>Cash on Delivery</strong>
                <p>You'll pay <b>${grandTotal.toFixed(2)}</b> in cash to the courier when your order arrives. No advance payment required.</p>
              </div>
            </div>
          )}

          {method === 'Card' && (
            <div className="pay-form-block">
              <div className="form-group">
                <label className="form-label">Card Number *</label>
                <input className="form-input" type="text"
                  placeholder="4242 4242 4242 4242"
                  value={cardForm.cardNumber}
                  onChange={(e) => setCardForm({ ...cardForm, cardNumber: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Cardholder Name *</label>
                <input className="form-input" type="text" placeholder="JOHN DOE"
                  value={cardForm.cardHolder}
                  onChange={(e) => setCardForm({ ...cardForm, cardHolder: e.target.value.toUpperCase() })} />
              </div>
              <div className="pmodal-grid-2">
                <div className="form-group">
                  <label className="form-label">Expiry *</label>
                  <input className="form-input" type="text" placeholder="MM/YY"
                    value={cardForm.expiry}
                    onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">CVV *</label>
                  <input className="form-input" type="password" placeholder="123" maxLength={4}
                    value={cardForm.cvv}
                    onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })} />
                </div>
              </div>
              <p className="pay-form-hint">Demo: any card works except numbers ending in 0000 (rejected).</p>
            </div>
          )}

          {isMfs && (
            <div className="pay-form-block">
              <div className="form-group">
                <label className="form-label">{method} Account Number *</label>
                <input className="form-input" type="tel" placeholder="01XXXXXXXXX"
                  value={mfsForm.phone}
                  onChange={(e) => setMfsForm({ ...mfsForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">PIN *</label>
                <input className="form-input" type="password" placeholder="••••" maxLength={6}
                  value={mfsForm.pin}
                  onChange={(e) => setMfsForm({ ...mfsForm, pin: e.target.value })} />
              </div>
              <p className="pay-form-hint">Demo: any 11-digit number + 4-digit PIN works (PINs ending in 0000 fail).</p>
            </div>
          )}

          {error && (
            <div className="form-error" style={{ marginTop: 16 }}>
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button
            className="btn-primary full-width"
            style={{ marginTop: 16, padding: 14, fontSize: 15, fontWeight: 700 }}
            disabled={placing}
          >
            <Lock size={16} />
            {placing ? (method === 'COD' ? 'Placing Order…' : 'Processing Payment…') : `Pay $${grandTotal.toFixed(2)} & Place Order`}
          </button>
          <p style={{ fontSize: 12, color: 'var(--text-4)', textAlign: 'center', marginTop: 12 }}>
            🔒 This is a demo gateway. No real charge occurs.
          </p>
        </form>

        <div className="checkout-summary-card">
          <h2>Order Summary</h2>
          {cart.items.map((item) => (
            <div key={item.id} className="checkout-item">
              <span className="checkout-item-name">{item.productName} ×{item.quantity}</span>
              <span className="checkout-item-price">${item.subtotal.toFixed(2)}</span>
            </div>
          ))}
          <div style={{ borderTop: '2px solid var(--border)', marginTop: 12, paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'var(--text-3)' }}>
              <span>Subtotal</span><span>${cart.totalAmount.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'var(--text-3)' }}>
              <span>Shipping</span><span style={{ color: 'var(--success)', fontWeight: 700 }}>FREE</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'var(--text-3)' }}>
              <span>Tax (8%)</span><span>${tax.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'var(--text-3)' }}>
              <span>Payment</span>
              <span style={{ fontWeight: 600, color: 'var(--text-1)' }}>
                {METHOD_VISUAL[method] ? methods.find((m) => m.method === method)?.displayName ?? method : method}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 800, color: 'var(--text-1)', paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <span>Total</span><span>${grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
