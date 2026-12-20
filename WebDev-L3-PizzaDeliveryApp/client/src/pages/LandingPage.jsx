import React from 'react';
import { Link } from 'react-router-dom';
import {
  Flame,
  Sparkles,
  Clock,
  ShieldCheck,
  CreditCard,
  BellRing,
  ArrowRight,
  Layers,
} from 'lucide-react';
import PizzaVisualPreview from '../components/PizzaVisualPreview';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-terracotta">
              <Flame size={14} /> Wood-Fired Artisan Pizza · Live Kitchen Sync
            </span>
            <h1 className="hero-title">
              Craft your exact pizza. Track every oven second live.
            </h1>
            <p className="hero-subtitle">
              Choose from 5 fermented crusts, 5 house sauces, 5 artisan cheeses, and 8 fire-roasted
              vegetables. Pay seamlessly via Razorpay Test Checkout and watch your order move from
              <strong> Order Received</strong> to <strong>In Kitchen</strong> to{' '}
              <strong>Sent to Delivery</strong> in real time.
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {user ? (
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  className="btn btn-primary btn-lg"
                >
                  Open {user.role === 'admin' ? 'Admin Command Center' : 'Pizza Dashboard'}
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">
                    Order Now (Register)
                    <ArrowRight size={18} />
                  </Link>
                  <Link to="/login" className="btn btn-outline btn-lg">
                    Customer Login
                  </Link>
                  <Link to="/admin/login" className="btn btn-dark btn-lg">
                    <ShieldCheck size={18} />
                    Admin Portal
                  </Link>
                </>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                gap: 24,
                marginTop: 32,
                paddingTop: 22,
                borderTop: '1px solid var(--border)',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                  5 × 5 × 5
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  Bases, Sauces & Cheeses
                </div>
              </div>
              <div>
                <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                  Real-Time
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  Socket.IO Kitchen Tracking
                </div>
              </div>
              <div>
                <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                  Auto-Stock
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  node-cron Threshold Alerts
                </div>
              </div>
            </div>
          </div>

          <div
            className="card"
            style={{
              padding: 30,
              background: 'linear-gradient(160deg, #fffdf9, #f5ead9)',
              textAlign: 'center',
            }}
          >
            <PizzaVisualPreview
              size={300}
              base={{ colorHex: '#D8A366', accentHex: '#8C5220' }}
              sauce={{ colorHex: '#C63D2F', accentHex: '#8F241A' }}
              cheese={{ colorHex: '#FFF8E7' }}
              veggies={[
                { name: 'Tri-Color Bell Peppers', colorHex: '#E63946', accentHex: '#F4A261' },
                { name: 'Kalamata Black Olives', colorHex: '#2E2A36' },
                { name: 'Organic Baby Spinach', colorHex: '#2D6A4F' },
                { name: 'Charred Sweet Corn', colorHex: '#F6C945' },
                { name: 'Cremini Mushrooms', colorHex: '#9C8169' },
              ]}
            />
            <div style={{ marginTop: 14 }}>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '1.15rem' }}>
                Interactive 4-Step Custom Builder
              </div>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-soft)', marginTop: 4 }}>
                Live visual preview synced with MongoDB kitchen inventory
              </div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ padding: '16px 0 64px' }}>
        <div className="container">
          <div className="grid-3">
            {[
              {
                Icon: Layers,
                title: '4-Step Custom Pizza Studio',
                desc: 'Pick from 5 bases, 5 sauces, 5 cheeses, and multi-select fresh vegetables with instant stock validation.',
              },
              {
                Icon: CreditCard,
                title: 'Razorpay Test Checkout',
                desc: 'Server-verified HMAC-SHA256 payment confirmation with automatic atomic ingredient stock deduction.',
              },
              {
                Icon: Clock,
                title: 'WebSocket Live Status',
                desc: 'Instant real-time push from Admin kitchen panel to Customer dashboard: Order Received → In Kitchen → Sent to Delivery.',
              },
              {
                Icon: ShieldCheck,
                title: 'Verified Auth & Separate Admin',
                desc: 'JWT authorization, email verification links, forgot-password flow, and an isolated Admin portal.',
              },
              {
                Icon: BellRing,
                title: 'Automated Cron Stock Alerts',
                desc: 'node-cron monitors bases, sauces, cheeses, and veggies and emails the admin whenever stock drops below threshold.',
              },
              {
                Icon: Sparkles,
                title: 'Zero-Friction Demo Ready',
                desc: 'Includes a built-in Dev Mail Inbox to inspect & click verification, reset, and low-stock emails without external SMTP.',
              },
            ].map(({ Icon, title, desc }) => (
              <div key={title} className="card card-pad">
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: 'var(--terracotta-soft)',
                    color: 'var(--terracotta)',
                    display: 'grid',
                    placeItems: 'center',
                    marginBottom: 14,
                  }}
                >
                  <Icon size={20} />
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.12rem' }}>{title}</h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-soft)', lineHeight: 1.6 }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
