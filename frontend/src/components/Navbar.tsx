import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, ShoppingCart, LogOut, Heart, User, Package, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useFavourites } from '../context/FavouritesContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { favourites } = useFavourites();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  const handleLogout = () => { logout(); setMenuOpen(false); navigate('/'); };

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/');

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Brand */}
        <Link to="/" className="nav-brand">
          <div className="nav-brand-logo">
            <ShoppingBag size={18} />
          </div>
          <span className="nav-brand-text">Shop<span>Easy</span></span>
        </Link>

        {/* Center links */}
        <div className="nav-links">
          <Link to="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>Home</Link>
          <Link to="/products" className={`nav-link ${isActive('/products') ? 'active' : ''}`}>Products</Link>
          {user && user.role !== 'Admin' && (
            <Link to="/orders" className={`nav-link ${isActive('/orders') ? 'active' : ''}`}>My Orders</Link>
          )}
          {user?.role === 'Admin' && (
            <Link to="/admin/products" className={`nav-link ${isActive('/admin') ? 'active' : ''}`}>
              Admin
            </Link>
          )}
        </div>

        {/* Right actions */}
        <div className="nav-right">
          {user ? (
            <>
              <Link to="/favourites" className="nav-cart-btn" title="Favourites">
                <Heart size={20} />
                {favourites.size > 0 && <span className="nav-cart-badge" style={{ background: '#ef4444' }}>{favourites.size}</span>}
              </Link>
              <Link to="/cart" className="nav-cart-btn" title="Cart">
                <ShoppingCart size={20} />
                {itemCount > 0 && <span className="nav-cart-badge">{itemCount}</span>}
              </Link>
              <div className="nav-user-wrap" ref={menuRef}>
                <button className="nav-user-chip" onClick={() => setMenuOpen(!menuOpen)} type="button">
                  <div className="nav-user-avatar">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="nav-user-name">{user.name.split(' ')[0]}</span>
                  <ChevronDown size={13} style={{ color: 'var(--text-4)', transform: menuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                </button>
                {menuOpen && (
                  <div className="nav-user-menu">
                    <div className="nav-user-menu-header">
                      <div className="nav-user-avatar lg">{user.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <div className="nav-user-menu-name">{user.name}</div>
                        <div className="nav-user-menu-role">{user.role}</div>
                      </div>
                    </div>
                    <Link to="/profile" className="nav-user-menu-item">
                      <User size={14} /> My Profile
                    </Link>
                    {user.role !== 'Admin' && (
                      <>
                        <Link to="/orders" className="nav-user-menu-item">
                          <Package size={14} /> My Orders
                        </Link>
                        <Link to="/favourites" className="nav-user-menu-item">
                          <Heart size={14} /> Favourites
                        </Link>
                      </>
                    )}
                    {user.role === 'Admin' && (
                      <Link to="/admin" className="nav-user-menu-item">
                        <Package size={14} /> Admin Dashboard
                      </Link>
                    )}
                    <button className="nav-user-menu-item danger" onClick={handleLogout}>
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Login</Link>
              <Link to="/register" className="btn-primary">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
