import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Plus,
  Clock,
  Star,
  Radio,
  ArrowRight,
  SlidersHorizontal,
  ShoppingBag,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import PizzaVisualPreview from '../components/PizzaVisualPreview';
import OrderTrackerStepper from '../components/OrderTrackerStepper';

export default function UserDashboard() {
  const { user, socket, showToast } = useAuth();
  const { addItem, itemCount, totalAmount } = useCart();
  const navigate = useNavigate();

  const [pizzas, setPizzas] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [spiceFilter, setSpiceFilter] = useState('All');

  const fetchDashboardData = useCallback(async () => {
    try {
      const [menuRes, ordersRes] = await Promise.all([api.get('/menu'), api.get('/orders/my')]);
      setPizzas(menuRes.data.pizzas || []);
      setOrders(ordersRes.data.orders || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    // Resilient polling fallback alongside WebSockets
    const poll = setInterval(fetchDashboardData, 15000);
    return () => clearInterval(poll);
  }, [fetchDashboardData]);

  // Real-time Socket.IO subscription for order status changes & inventory updates
  useEffect(() => {
    if (!socket) return undefined;

    const handleOrderUpdate = (updatedOrder) => {
      setOrders((prev) => {
        const exists = prev.some((o) => o._id === updatedOrder._id);
        if (exists) {
          return prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o));
        }
        return [updatedOrder, ...prev];
      });
      showToast(`Order ${updatedOrder.orderNumber} is now "${updatedOrder.status}"!`);
    };

    const handleInventoryUpdate = () => {
      api.get('/menu').then((res) => setPizzas(res.data.pizzas || [])).catch(() => {});
    };

    socket.on('order:statusUpdated', handleOrderUpdate);
    socket.on('inventory:updated', handleInventoryUpdate);

    return () => {
      socket.off('order:statusUpdated', handleOrderUpdate);
      socket.off('inventory:updated', handleInventoryUpdate);
    };
  }, [socket, showToast]);

  const handleAddSignature = (pizza) => {
    addItem({
      cartKey: `sig:${pizza._id}`,
      type: 'signature',
      pizzaId: pizza._id,
      name: pizza.name,
      unitPrice: pizza.price,
      base: pizza.ingredients?.base,
      sauce: pizza.ingredients?.sauce,
      cheese: pizza.ingredients?.cheese,
      veggies: pizza.ingredients?.veggies || [],
    });
    showToast(`Added "${pizza.name}" to your order summary.`);
  };

  const activeOrders = orders.filter((o) => o.status !== 'Delivered');
  const visiblePizzas =
    spiceFilter === 'All' ? pizzas : pizzas.filter((p) => p.spiceLevel === spiceFilter);

  return (
    <div className="container" style={{ padding: '32px 24px 72px' }}>
      {/* Welcome & Custom Builder Banner */}
      <div
        className="card"
        style={{
          padding: '28px 30px',
          background: 'linear-gradient(125deg, #1c1917 0%, #3b2218 65%, #6b2d1b 100%)',
          color: '#fff',
          marginBottom: 28,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 24,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ maxWidth: 620 }}>
          <span
            className="badge"
            style={{ background: 'rgba(255,255,255,0.14)', color: '#fed7aa' }}
          >
            <Sparkles size={13} /> Welcome back, {user?.name}
          </span>
          <h1 style={{ margin: '10px 0 8px', fontSize: 'clamp(1.7rem, 3vw, 2.35rem)', color: '#fff' }}>
            Wood-Fired Pizza Varieties & Custom Studio
          </h1>
          <p style={{ margin: 0, color: '#e7e5e4', lineHeight: 1.6, fontSize: '0.95rem' }}>
            Pick one of our chef-crafted signature pies below, or launch our 4-step Custom Pizza
            Builder to choose your exact base, sauce, cheese, and garden veggies.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/builder" className="btn btn-primary btn-lg">
            <SlidersHorizontal size={18} />
            Build Custom Pizza
          </Link>
          {itemCount > 0 && (
            <Link
              to="/checkout"
              className="btn btn-lg"
              style={{ background: '#fff', color: 'var(--ink)' }}
            >
              <ShoppingBag size={18} />
              Order Summary ({itemCount} · ₹{totalAmount})
            </Link>
          )}
        </div>
      </div>

      {/* Real-Time Active Order Tracking Widget */}
      {activeOrders.length > 0 && (
        <section style={{ marginBottom: 34 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
              gap: 12,
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1.45rem', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Radio size={20} style={{ color: 'var(--terracotta)' }} />
              Live Order Tracking
            </h2>
            <Link to="/orders" className="btn btn-outline btn-sm">
              View All Orders ({orders.length}) <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {activeOrders.slice(0, 2).map((order) => (
              <div key={order._id} className="card card-pad">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span className="mono" style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                        {order.orderNumber}
                      </span>
                      <span className="badge badge-terracotta">{order.status}</span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                        Placed {new Date(order.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.86rem', color: 'var(--ink-soft)', marginTop: 6 }}>
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                    </div>
                  </div>
                  <div className="tabular" style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                    ₹{order.totalAmount}
                  </div>
                </div>
                <OrderTrackerStepper status={order.status} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Available Pizza Varieties */}
      <section>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.65rem' }}>Available Signature Pizza Varieties</h2>
            <p style={{ margin: '4px 0 0', color: 'var(--ink-soft)', fontSize: '0.92rem' }}>
              Freshly stretched to order — synced directly with live kitchen inventory.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {['All', 'Mild', 'Medium', 'Fiery'].map((level) => (
              <button
                key={level}
                type="button"
                className={`btn btn-sm ${spiceFilter === level ? 'btn-dark' : 'btn-outline'}`}
                onClick={() => setSpiceFilter(level)}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="card card-pad" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
            Warming up the wood-fired oven & loading menu...
          </div>
        ) : (
          <div className="grid-3">
            {visiblePizzas.map((pizza) => (
              <article
                key={pizza._id}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
              >
                <div
                  style={{
                    background: 'linear-gradient(180deg, #faf3e8, #fff)',
                    padding: '20px 16px 10px',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <span className="badge badge-terracotta">{pizza.badge}</span>
                    <span className="badge badge-gold">
                      <Star size={12} fill="currentColor" /> {pizza.rating}
                    </span>
                  </div>
                  <PizzaVisualPreview
                    size={170}
                    base={pizza.ingredients?.base}
                    sauce={pizza.ingredients?.sauce}
                    cheese={pizza.ingredients?.cheese}
                    veggies={pizza.ingredients?.veggies || []}
                  />
                </div>

                <div style={{ padding: '16px 20px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{pizza.name}</h3>
                    <span className="tabular" style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--terracotta)' }}>
                      ₹{pizza.price}
                    </span>
                  </div>

                  <p style={{ margin: '8px 0 12px', fontSize: '0.86rem', color: 'var(--ink-soft)', lineHeight: 1.55, flex: 1 }}>
                    {pizza.description}
                  </p>

                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--ink-muted)',
                      background: 'var(--surface-muted)',
                      padding: '8px 10px',
                      borderRadius: 10,
                      marginBottom: 14,
                      lineHeight: 1.5,
                    }}
                  >
                    <strong>Base:</strong> {pizza.baseName} · <strong>Sauce:</strong> {pizza.sauceName}
                    <br />
                    <strong>Cheese:</strong> {pizza.cheeseName}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      marginBottom: 12,
                      fontSize: '0.78rem',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} /> {pizza.prepTimeMins} mins
                    </span>
                    <span className={`badge ${pizza.inStock ? 'badge-basil' : 'badge-danger'}`}>
                      {pizza.inStock ? 'In Stock' : 'Ingredients Out of Stock'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      disabled={!pizza.inStock}
                      onClick={() => handleAddSignature(pizza)}
                    >
                      <Plus size={15} /> Add to Order
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => navigate('/builder', { state: { preset: pizza } })}
                    >
                      Customize
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
