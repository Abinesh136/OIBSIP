import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Flame,
  ShoppingBag,
  ChefHat,
  PackageCheck,
  ShieldCheck,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    const wasAdmin = user?.role === 'admin';
    logout();
    navigate(wasAdmin ? '/admin/login' : '/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={user?.role === 'admin' ? '/admin' : user ? '/dashboard' : '/'} className="brand">
          <span className="brand-mark">
            <Flame size={22} />
          </span>
          <span>Forno Vivo</span>
        </Link>

        <nav className="nav-links">
          {!user && (
            <>
              <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Home
              </NavLink>
              <NavLink to="/login" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Customer Login
              </NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">
                Create Account
              </NavLink>
              <NavLink
                to="/admin/login"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                title="Dedicated Admin Portal"
              >
                <ShieldCheck size={16} />
                Admin Portal
              </NavLink>
            </>
          )}

          {user && user.role === 'user' && (
            <>
              <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <ChefHat size={16} />
                Menu
              </NavLink>
              <NavLink to="/builder" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Sparkles size={16} />
                Build Custom Pizza
              </NavLink>
              <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <PackageCheck size={16} />
                Live Orders
              </NavLink>
              <NavLink to="/checkout" className="btn btn-primary btn-sm">
                <ShoppingBag size={16} />
                Summary
                {itemCount > 0 && (
                  <span
                    style={{
                      background: '#fff',
                      color: 'var(--terracotta-dark)',
                      borderRadius: 999,
                      padding: '1px 7px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                    }}
                  >
                    {itemCount}
                  </span>
                )}
              </NavLink>
              <span className="badge badge-gold" style={{ marginLeft: 4 }}>
                {user.name.split(' ')[0]}
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          )}

          {user && user.role === 'admin' && (
            <>
              <span className="badge badge-dark">
                <ShieldCheck size={14} />
                Admin: {user.name}
              </span>
              <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Command Center
              </NavLink>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Sign Out
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
