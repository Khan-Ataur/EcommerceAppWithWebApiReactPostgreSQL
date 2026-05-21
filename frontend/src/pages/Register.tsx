import { useState, FormEvent, ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface RegisterForm {
  name: string; email: string; phone: string; address: string;
  password: string; confirm: string;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<RegisterForm>({ name: '', email: '', phone: '', address: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setError('');
    setLoading(true);
    try {
      await register(
        form.name, form.email, form.password,
        form.phone || null, form.address || null
      );
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Try a different email.');
    } finally {
      setLoading(false);
    }
  };

  const upd = (k: keyof RegisterForm) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon"><ShoppingBag size={24} /></div>
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-sub">Join ShopEasy — it's free!</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input className="form-input" type="text" placeholder="John Doe" value={form.name} onChange={upd('name')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input className="form-input" type="email" placeholder="you@example.com" value={form.email} onChange={upd('email')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number <span style={{ color: 'var(--text-4)', fontWeight: 500 }}>(optional)</span></label>
            <input className="form-input" type="tel" placeholder="+1 555 123 4567" value={form.phone} onChange={upd('phone')} />
          </div>
          <div className="form-group">
            <label className="form-label">Default Shipping Address <span style={{ color: 'var(--text-4)', fontWeight: 500 }}>(optional)</span></label>
            <textarea className="form-input" rows={2} placeholder="Street, City, State, ZIP, Country"
              value={form.address} onChange={upd('address')} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input className="form-input" type="password" placeholder="Min. 6 characters" value={form.password} onChange={upd('password')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <input className="form-input" type="password" placeholder="Repeat password" value={form.confirm} onChange={upd('confirm')} required />
            </div>
          </div>

          {error && (
            <div className="form-error">
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button
            className="btn-primary full-width"
            style={{ marginTop: 20, padding: 13, fontSize: 15, fontWeight: 700 }}
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p style={{ fontSize: 11, color: 'var(--text-4)', textAlign: 'center', marginTop: 12 }}>
          By registering you agree to our Terms & Privacy Policy. You can update your phone and address later.
        </p>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
