import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldCheck,
  Package,
  ClipboardList,
  BellRing,
  RefreshCw,
  IndianRupee,
  AlertTriangle,
  Play,
  Plus,
  Check,
  ArrowRight,
  Clock,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ORDER_STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery', 'Delivered'];
const CATEGORY_LABELS = {
  all: 'All Categories',
  base: 'Pizza Bases',
  sauce: 'Sauces',
  cheese: 'Cheeses',
  veggie: 'Vegetables',
};

export default function AdminDashboard() {
  const { socket, showToast } = useAuth();
  const [tab, setTab] = useState('orders');

  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('all');
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState('');
  const [runningAudit, setRunningAudit] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'veggie',
    description: '',
    price: 40,
    stock: 40,
    threshold: 20,
    unit: 'portions',
    colorHex: '#2D6A4F',
  });

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, ordersRes, invRes, alertsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/orders'),
        api.get('/admin/inventory'),
        api.get('/admin/alerts'),
      ]);
      setStats(statsRes.data);
      setOrders(ordersRes.data.orders || []);
      setInventory(invRes.data.items || []);
      setAlerts(alertsRes.data.alerts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const poll = setInterval(loadAll, 20000);
    return () => clearInterval(poll);
  }, [loadAll]);

  // Real-time Socket.IO events for Admin
  useEffect(() => {
    if (!socket) return undefined;

    const onNewOrder = (order) => {
      setOrders((prev) => [order, ...prev.filter((o) => o._id !== order._id)]);
      showToast(`New incoming order ${order.orderNumber} (₹${order.totalAmount})!`);
      loadAll();
    };

    const onOrderUpdated = (updated) => {
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
    };

    const onLowStock = (payload) => {
      showToast(
        `LOW STOCK ALERT: ${payload.alerts?.length || 1} ingredient(s) below threshold — email dispatched!`,
        'danger'
      );
      loadAll();
    };

    socket.on('order:new', onNewOrder);
    socket.on('order:statusUpdated', onOrderUpdated);
    socket.on('inventory:lowStock', onLowStock);

    return () => {
      socket.off('order:new', onNewOrder);
      socket.off('order:statusUpdated', onOrderUpdated);
      socket.off('inventory:lowStock', onLowStock);
    };
  }, [socket, showToast, loadAll]);

  const handleStatusChange = async (orderId, newStatus) => {
    setSavingId(orderId);
    try {
      const res = await api.patch(`/admin/orders/${orderId}/status`, { status: newStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data.order : o)));
      showToast(`Order ${res.data.order.orderNumber} pushed live as "${newStatus}"`);
      api.get('/admin/stats').then((r) => setStats(r.data)).catch(() => {});
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed.', 'danger');
    } finally {
      setSavingId('');
    }
  };

  const getDraft = (item) =>
    drafts[item._id] || { stock: item.stock, threshold: item.threshold, price: item.price };

  const setDraftField = (item, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [item._id]: {
        ...getDraft(item),
        [field]: value,
      },
    }));
  };

  const handleSaveInventory = async (item, overridePayload = null) => {
    setSavingId(item._id);
    try {
      const payload = overridePayload || getDraft(item);
      const res = await api.patch(`/admin/inventory/${item._id}`, payload);
      setInventory((prev) => prev.map((i) => (i._id === item._id ? res.data.item : i)));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[item._id];
        return next;
      });
      showToast(
        res.data.alertTriggered
          ? `${res.data.message} — Low-stock email alert sent!`
          : res.data.message,
        res.data.alertTriggered ? 'danger' : 'info'
      );
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Inventory update failed.', 'danger');
    } finally {
      setSavingId('');
    }
  };

  const handleAddInventoryItem = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/inventory', newItem);
      showToast(`Added "${newItem.name}" to inventory.`);
      setShowAddForm(false);
      setNewItem({
        name: '',
        category: 'veggie',
        description: '',
        price: 40,
        stock: 40,
        threshold: 20,
        unit: 'portions',
        colorHex: '#2D6A4F',
      });
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add item.', 'danger');
    }
  };

  const handleRunStockAudit = async () => {
    setRunningAudit(true);
    try {
      const res = await api.post('/admin/alerts/run-check');
      showToast(res.data.message, res.data.result?.alertedItems?.length > 0 ? 'danger' : 'info');
      loadAll();
    } catch (err) {
      showToast('Stock audit failed.', 'danger');
    } finally {
      setRunningAudit(false);
    }
  };

  const visibleOrders =
    statusFilter === 'All' ? orders : orders.filter((o) => o.status === statusFilter);
  const visibleInventory =
    catFilter === 'all' ? inventory : inventory.filter((i) => i.category === catFilter);

  return (
    <div className="container" style={{ padding: '30px 24px 76px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 24,
        }}
      >
        <div>
          <span className="badge badge-dark">
            <ShieldCheck size={13} /> Kitchen & Inventory Operations
          </span>
          <h1 style={{ margin: '8px 0 4px', fontSize: '2.1rem' }}>Admin Command Center</h1>
          <p style={{ margin: 0, color: 'var(--ink-soft)', fontSize: '0.92rem' }}>
            Real-time order dispatch, automated stock deduction, manual restock controls, and node-cron low-stock email monitoring.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={runningAudit}
            onClick={handleRunStockAudit}
          >
            <Play size={14} />
            {runningAudit ? 'Auditing...' : 'Run Stock Audit Now'}
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 700 }}>
            <span>TOTAL REVENUE</span>
            <IndianRupee size={17} />
          </div>
          <div className="font-display tabular" style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 8 }}>
            ₹{stats?.totalRevenue ?? 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
            Across {stats?.totalOrders ?? 0} verified order(s)
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 700 }}>
            <span>ACTIVE KITCHEN ORDERS</span>
            <ClipboardList size={17} />
          </div>
          <div className="font-display tabular" style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: 8, color: 'var(--terracotta)' }}>
            {stats?.activeOrders ?? 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
            WebSocket live sync enabled
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 700 }}>
            <span>LOW-STOCK ITEMS</span>
            <AlertTriangle size={17} style={{ color: stats?.lowStockCount > 0 ? 'var(--danger)' : 'var(--basil)' }} />
          </div>
          <div
            className="font-display tabular"
            style={{
              fontSize: '1.85rem',
              fontWeight: 800,
              marginTop: 8,
              color: stats?.lowStockCount > 0 ? 'var(--danger)' : 'var(--basil)',
            }}
          >
            {stats?.lowStockCount ?? 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
            Out of {stats?.totalInventoryItems ?? 0} tracked ingredients
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.82rem', fontWeight: 700 }}>
            <span>CRON STOCK MONITOR</span>
            <Clock size={17} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
            <span className="badge badge-basil">{stats?.cron?.active ? 'ACTIVE' : 'OFFLINE'}</span>
            <span className="mono" style={{ fontSize: '0.84rem', fontWeight: 700 }}>
              {stats?.cron?.schedule || '*/5 * * * *'}
            </span>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 8 }}>
            Alerts logged: {stats?.recentAlertsCount ?? 0}
          </div>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn ${tab === 'orders' ? 'btn-dark' : 'btn-outline'}`}
          onClick={() => setTab('orders')}
        >
          <ClipboardList size={17} />
          Order Management ({orders.length})
        </button>
        <button
          type="button"
          className={`btn ${tab === 'inventory' ? 'btn-dark' : 'btn-outline'}`}
          onClick={() => setTab('inventory')}
        >
          <Package size={17} />
          Inventory Dashboard ({inventory.length})
          {stats?.lowStockCount > 0 && (
            <span className="badge badge-danger" style={{ marginLeft: 4 }}>
              {stats.lowStockCount} Low
            </span>
          )}
        </button>
        <button
          type="button"
          className={`btn ${tab === 'alerts' ? 'btn-dark' : 'btn-outline'}`}
          onClick={() => setTab('alerts')}
        >
          <BellRing size={17} />
          Automated Stock Alerts ({alerts.length})
        </button>
      </div>

      {loading && <div className="card card-pad">Loading Admin Command Center...</div>}

      {/* TAB 1: ORDER MANAGEMENT PANEL */}
      {!loading && tab === 'orders' && (
        <section className="card card-pad">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Incoming Orders & Real-Time Dispatch</h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
                Updating any order status immediately updates the customer's dashboard via WebSockets.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['All', ...ORDER_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {visibleOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '42px 16px', color: 'var(--ink-muted)' }}>
              No confirmed orders match this filter yet. Place a customer order to test live dispatch!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {visibleOrders.map((order) => {
                const currentIdx = ORDER_STATUSES.indexOf(order.status);
                const nextStatus =
                  currentIdx >= 0 && currentIdx < ORDER_STATUSES.length - 1
                    ? ORDER_STATUSES[currentIdx + 1]
                    : null;

                return (
                  <div
                    key={order._id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 14,
                      padding: 18,
                      background: 'var(--surface-muted)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: 14,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="mono" style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                            {order.orderNumber}
                          </span>
                          <span
                            className={`badge ${
                              order.status === 'Delivered'
                                ? 'badge-basil'
                                : order.status === 'Sent to Delivery'
                                  ? 'badge-gold'
                                  : 'badge-terracotta'
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="tabular" style={{ fontWeight: 800 }}>
                            ₹{order.totalAmount}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', marginTop: 6 }}>
                          <strong>{order.customerName}</strong> ({order.customerEmail}) · {order.phone}
                          <br />
                          Address: {order.deliveryAddress}
                          {order.notes && ` · Note: "${order.notes}"`}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <select
                          className="select"
                          style={{ width: 'auto', padding: '8px 12px', fontSize: '0.85rem' }}
                          value={order.status}
                          disabled={savingId === order._id}
                          onChange={(e) => handleStatusChange(order._id, e.target.value)}
                          aria-label={`Change status for ${order.orderNumber}`}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        {nextStatus && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={savingId === order._id}
                            onClick={() => handleStatusChange(order._id, nextStatus)}
                          >
                            Move to {nextStatus} <ArrowRight size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          style={{
                            background: '#fff',
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                            padding: '8px 12px',
                            fontSize: '0.8rem',
                          }}
                        >
                          <strong>
                            {item.quantity}× {item.name}
                          </strong>
                          <div style={{ color: 'var(--ink-muted)', marginTop: 2 }}>
                            {item.base?.name} · {item.sauce?.name} · {item.cheese?.name}
                            {item.veggies?.length > 0 && ` · ${item.veggies.map((v) => v.name).join(', ')}`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: INVENTORY DASHBOARD */}
      {!loading && tab === 'inventory' && (
        <section className="card card-pad">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
                Kitchen Inventory (Bases · Sauces · Cheeses · Vegetables)
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
                Stock automatically decrements on confirmed orders. Dropping below threshold triggers an automated Admin email alert.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowAddForm((v) => !v)}
            >
              <Plus size={15} /> {showAddForm ? 'Close Form' : 'Add Ingredient'}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddInventoryItem}
              style={{
                background: 'var(--surface-muted)',
                border: '1px solid var(--border-strong)',
                borderRadius: 14,
                padding: 18,
                marginBottom: 20,
              }}
            >
              <div className="grid-4">
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Name</label>
                  <input
                    className="input"
                    required
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    placeholder="e.g., Roasted Zucchini"
                  />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Category</label>
                  <select
                    className="select"
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                  >
                    <option value="base">Pizza Base</option>
                    <option value="sauce">Sauce</option>
                    <option value="cheese">Cheese</option>
                    <option value="veggie">Vegetable</option>
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Price (₹)</label>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    required
                    value={newItem.price}
                    onChange={(e) => setNewItem({ ...newItem, price: Number(e.target.value) })}
                  />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Stock / Threshold</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      required
                      value={newItem.stock}
                      onChange={(e) => setNewItem({ ...newItem, stock: Number(e.target.value) })}
                      title="Initial Stock"
                    />
                    <input
                      className="input"
                      type="number"
                      min={1}
                      required
                      value={newItem.threshold}
                      onChange={(e) => setNewItem({ ...newItem, threshold: Number(e.target.value) })}
                      title="Low-Stock Alert Threshold"
                    />
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
                <input
                  className="input"
                  placeholder="Short description..."
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Ingredient
                </button>
              </div>
            </form>
          )}

          {/* Category Filter Bar */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`btn btn-sm ${catFilter === key ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setCatFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ingredient</th>
                  <th>Category</th>
                  <th>Health</th>
                  <th style={{ width: 130 }}>Stock</th>
                  <th style={{ width: 120 }}>Threshold</th>
                  <th style={{ width: 100 }}>Price (₹)</th>
                  <th>Manual Update</th>
                </tr>
              </thead>
              <tbody>
                {visibleInventory.map((item) => {
                  const draft = getDraft(item);
                  const isOut = item.stock === 0;
                  const isLow = item.stock > 0 && item.stock < item.threshold;
                  const pct = Math.min(100, Math.round((item.stock / Math.max(item.threshold * 2, 1)) * 100));

                  return (
                    <tr key={item._id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: '50%',
                              background: item.colorHex,
                              border: '1px solid rgba(0,0,0,0.16)',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: 700 }}>{item.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{item.unit}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-gold" style={{ textTransform: 'capitalize' }}>
                          {item.category}
                        </span>
                      </td>
                      <td style={{ minWidth: 130 }}>
                        <span
                          className={`badge ${isOut ? 'badge-danger' : isLow ? 'badge-danger' : 'badge-basil'}`}
                          style={{ marginBottom: 6 }}
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock!' : 'Healthy'}
                        </span>
                        <div className="stock-meter">
                          <div
                            className="stock-meter-fill"
                            style={{
                              width: `${pct}%`,
                              background: isOut || isLow ? 'var(--danger)' : 'var(--basil)',
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          className="input tabular"
                          style={{ padding: '7px 10px' }}
                          value={draft.stock}
                          onChange={(e) => setDraftField(item, 'stock', Number(e.target.value))}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          className="input tabular"
                          style={{ padding: '7px 10px' }}
                          value={draft.threshold}
                          onChange={(e) => setDraftField(item, 'threshold', Number(e.target.value))}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          className="input tabular"
                          style={{ padding: '7px 10px' }}
                          value={draft.price}
                          onChange={(e) => setDraftField(item, 'price', Number(e.target.value))}
                        />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-basil btn-sm"
                            disabled={savingId === item._id}
                            onClick={() => handleSaveInventory(item)}
                          >
                            <Check size={14} /> Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={savingId === item._id}
                            onClick={() => handleSaveInventory(item, { delta: 15 })}
                            title="Quick restock +15"
                          >
                            +15
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={savingId === item._id}
                            onClick={() => handleSaveInventory(item, { delta: -5 })}
                            title="Consume -5 (great for testing low-stock email alerts)"
                          >
                            -5
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: AUTOMATED LOW-STOCK ALERTS & CRON */}
      {!loading && tab === 'alerts' && (
        <section className="card card-pad">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
              marginBottom: 20,
              paddingBottom: 18,
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem' }}>Automated Stock Alert Engine (node-cron + Nodemailer)</h2>
              <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
                Scheduled expression: <code className="mono">{stats?.cron?.schedule || '*/5 * * * *'}</code> · Runs completed:{' '}
                <strong>{stats?.cron?.runsCompleted ?? 0}</strong> · Last run:{' '}
                <strong>
                  {stats?.cron?.lastRunAt ? new Date(stats.cron.lastRunAt).toLocaleString() : 'Waiting for first interval'}
                </strong>
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={runningAudit}
              onClick={handleRunStockAudit}
            >
              <Play size={16} />
              {runningAudit ? 'Running Threshold Check...' : 'Trigger Stock Audit Now'}
            </button>
          </div>

          <div className="alert alert-info">
            <BellRing size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>How to demo automated alerts:</strong> Lower any Pizza Base below 20 units (either by placing orders or using the{' '}
              <code>-5</code> button in Inventory). An automated email is immediately sent to the Admin email (inspectable in{' '}
              <em>Dev Mail Inbox</em> at bottom-right or via real SMTP) and logged below!
            </span>
          </div>

          {alerts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--ink-muted)' }}>
              No low-stock alerts triggered yet — all kitchen ingredients are comfortably above threshold.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Ingredient</th>
                    <th>Category</th>
                    <th>Stock vs Threshold</th>
                    <th>Triggered By</th>
                    <th>Email Sent To</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((alert) => (
                    <tr key={alert._id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                        {new Date(alert.createdAt).toLocaleString()}
                      </td>
                      <td style={{ fontWeight: 700 }}>{alert.itemName}</td>
                      <td style={{ textTransform: 'capitalize' }}>{alert.category}</td>
                      <td>
                        <span className="badge badge-danger tabular">
                          {alert.stockAtAlert} &lt; {alert.threshold}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-dark" style={{ textTransform: 'uppercase' }}>
                          {alert.triggeredBy}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.84rem' }}>
                        {alert.recipientEmail}{' '}
                        <span className="badge badge-gold">{alert.emailDelivery}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
