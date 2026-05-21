import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#6366f1,#4f46e5)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShoppingBag size={16} color="white" />
              </div>
              <span className="footer-brand-text">ShopEasy</span>
            </div>
            <p className="footer-brand-desc">
              Your one-stop destination for premium products at unbeatable prices. Quality, trust, and convenience — all in one place.
            </p>
          </div>
          <div>
            <p className="footer-col-title">Shop</p>
            <div className="footer-links">
              <Link to="/products">All Products</Link>
              <Link to="/products?categoryId=1">Electronics</Link>
              <Link to="/products?categoryId=2">Clothing</Link>
              <Link to="/products?categoryId=3">Books</Link>
            </div>
          </div>
          <div>
            <p className="footer-col-title">Account</p>
            <div className="footer-links">
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
              <Link to="/orders">My Orders</Link>
              <Link to="/cart">Cart</Link>
            </div>
          </div>
          <div>
            <p className="footer-col-title">Support</p>
            <div className="footer-links">
              <a href="#">Help Center</a>
              <a href="#">Shipping Policy</a>
              <a href="#">Returns</a>
              <a href="#">Contact Us</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} ShopEasy. All rights reserved.</span>
          <span>Built with React + ASP.NET Core</span>
        </div>
      </div>
    </footer>
  );
}
