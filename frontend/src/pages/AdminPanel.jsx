import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AdminPanel() {
  const { customer: currentAdmin, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [users, setUsers] = useState([]);
  const [cacheTag, setCacheTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  // New hub form state
  const [hubName, setHubName] = useState('');
  const [hubCity, setHubCity] = useState('');
  const [hubPincode, setHubPincode] = useState('');
  const [creatingHub, setCreatingHub] = useState(false);

  useEffect(() => {
    if (role !== 'admin') return;
    let cancelled = false;

    async function loadAdminConsole() {
      setLoading(true);
      setError('');
      try {
        const [hubsRes, parcelsRes, usersRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/hubs`),
          fetch(`${API_URL}/api/v1/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/api/v1/users`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (parcelsRes.status === 401 || usersRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const xCache = hubsRes.headers.get('X-Cache');
        const [hubsData, parcelsData, usersData] = await Promise.all([
          hubsRes.json(),
          parcelsRes.json(),
          usersRes.json(),
        ]);

        if (!parcelsRes.ok) throw new Error(parcelsData.message || 'Failed to load parcels');
        if (!usersRes.ok) throw new Error(usersData.message || 'Failed to load users');

        if (!cancelled) {
          if (xCache) setCacheTag(xCache);
          setHubs(hubsData.hubs || []);
          setParcels(parcelsData.parcels || []);
          setUsers(usersData.users || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load admin command console.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAdminConsole();
    return () => {
      cancelled = true;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'admin') {
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  async function handleCreateHub(e) {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    setCreatingHub(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/hubs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: hubName.trim(),
          city: hubCity.trim(),
          pincode: hubPincode.trim(),
          isOperational: true,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not create hub');

      setHubs((prev) => [...prev, data.hub].sort((a, b) => a.name.localeCompare(b.name)));
      setCacheTag('INVALIDATED');
      setHubName('');
      setHubCity('');
      setHubPincode('');
      setStatusMessage(`Created hub "${data.hub.name}" (${data.hub.city}) and cleared cache.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingHub(false);
    }
  }

  async function handleToggleHub(hubId) {
    setError('');
    setStatusMessage('');
    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Hub toggle failed');

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setCacheTag('INVALIDATED');
      setStatusMessage(
        `${data.hub.name} is now ${data.hub.isOperational ? 'Operational' : 'Offline'} (cache cleared).`
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRoleChange(userId, nextRole) {
    setError('');
    setStatusMessage('');
    try {
      const res = await fetch(`${API_URL}/api/v1/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: nextRole }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Role update failed');

      setUsers((prev) => prev.map((u) => (u._id === data.user._id ? data.user : u)));
      setStatusMessage(`Updated ${data.user.name} role to "${data.user.role}".`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAdvanceParcel(parcel) {
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;
    const nextStatus = FLOW[idx + 1];

    setError('');
    setStatusMessage('');
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Status advance failed');

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setStatusMessage(`Parcel ${parcel.trackingId} moved to "${data.parcel.status}".`);
    } catch (err) {
      setError(err.message);
    }
  }

  const operationalHubCount = hubs.filter((h) => h.isOperational).length;
  const totalRevenue = parcels
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + (Number(p.charge) || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">ADMINISTRATOR CONTROL MATRIX</div>
          <h1 className="page-title">Admin Command Console</h1>
        </div>

        {cacheTag && (
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 700,
              padding: '6px 12px',
              border: '2px solid var(--border)',
              borderRadius: '999px',
              background: 'var(--ochre-soft)',
            }}
          >
            HUBS CACHE STATE: {cacheTag}
          </div>
        )}
      </div>

      {statusMessage && (
        <div className="alert alert-success" style={{ marginBottom: '16px' }}>
          {statusMessage}
        </div>
      )}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="loader-stamp">Loading network hubs, users, and shipment ledger...</div>
      ) : (
        <>
          <div className="metrics-strip">
            <div className="metric-box">
              <div className="metric-value">{users.length}</div>
              <div className="metric-label">Registered Accounts</div>
            </div>
            <div className="metric-box">
              <div className="metric-value">
                {operationalHubCount}/{hubs.length}
              </div>
              <div className="metric-label">Operational Hubs</div>
            </div>
            <div className="metric-box">
              <div className="metric-value">{parcels.length}</div>
              <div className="metric-label">Total Shipments</div>
            </div>
            <div className="metric-box">
              <div className="metric-value">₹{totalRevenue}</div>
              <div className="metric-label">Booked Revenue</div>
            </div>
          </div>

          <div className="agent-grid" style={{ marginBottom: '24px' }}>
            {/* Hub Registry & Creation */}
            <section className="stamp-card" style={{ padding: '22px' }}>
              <div className="eyebrow">HUB NETWORK MANAGEMENT</div>
              <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px' }}>
                Register &amp; Toggle Hubs
              </h2>

              <form
                onSubmit={handleCreateHub}
                style={{
                  display: 'grid',
                  gap: '10px',
                  marginBottom: '18px',
                  paddingBottom: '18px',
                  borderBottom: '2px dashed var(--border-soft)',
                }}
              >
                <div className="field-group">
                  <label className="field-label" htmlFor="hub-name">
                    Hub Name
                  </label>
                  <input
                    id="hub-name"
                    type="text"
                    className="field-input"
                    placeholder="e.g. Rajkot Saurashtra Depot"
                    value={hubName}
                    onChange={(e) => setHubName(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="field-group">
                    <label className="field-label" htmlFor="hub-city">
                      City
                    </label>
                    <input
                      id="hub-city"
                      type="text"
                      className="field-input"
                      placeholder="Rajkot"
                      value={hubCity}
                      onChange={(e) => setHubCity(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="hub-pincode">
                      6-Digit Pincode
                    </label>
                    <input
                      id="hub-pincode"
                      type="text"
                      className="field-input"
                      placeholder="360001"
                      pattern="\d{6}"
                      value={hubPincode}
                      onChange={(e) => setHubPincode(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={creatingHub}>
                  {creatingHub ? 'Adding Hub...' : '+ Add Operational Hub'}
                </button>
              </form>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {hubs.map((hub) => (
                  <div key={hub._id} className="hub-row">
                    <div>
                      <div style={{ fontWeight: 700 }}>{hub.name}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--ink-muted)' }}>
                        {hub.city} · {hub.pincode}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${hub.isOperational ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleToggleHub(hub._id)}
                    >
                      {hub.isOperational ? 'Operational' : 'Offline'}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* User & Role Management */}
            <section className="stamp-card" style={{ padding: '22px' }}>
              <div className="eyebrow">ACCESS &amp; ROLE CONTROL</div>
              <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px' }}>
                Accounts &amp; Roles
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {users.map((u) => {
                  const isSelf = currentAdmin?.id === u._id || currentAdmin?._id === u._id;
                  return (
                    <div key={u._id} className="hub-row" style={{ flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {u.name}{' '}
                          {isSelf && (
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--vermilion)' }}>
                              (You)
                            </span>
                          )}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--ink-muted)' }}>
                          {u.email}
                          {u.phone ? ` · ${u.phone}` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          className={`role-chip ${
                            u.role === 'admin' ? 'admin' : u.role === 'agent' ? 'agent' : ''
                          }`}
                        >
                          {u.role}
                        </span>
                        <select
                          aria-label={`Change role for ${u.email}`}
                          className="field-select"
                          style={{ width: 'auto', padding: '6px 10px', fontSize: '12px' }}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        >
                          <option value="customer">customer</option>
                          <option value="agent">agent</option>
                          <option value="admin">admin</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* All Parcels Ledger */}
          <section className="stamp-card" style={{ padding: '22px' }}>
            <div className="eyebrow">NETWORK-WIDE MANIFEST</div>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px' }}>
              All Shipments &amp; Dispatch Overrides
            </h2>

            {parcels.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>
                No parcels booked across the network yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {parcels.map((parcel) => {
                  const idx = FLOW.indexOf(parcel.status);
                  const nextStatus = idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                  return (
                    <div key={parcel._id} className="hub-row" style={{ flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                          {parcel.trackingId} · ₹{parcel.charge}
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                          {parcel.customerId?.name || 'Customer'} ({parcel.originHubId?.city || 'Hub'} →{' '}
                          {parcel.destinationCity}) · {parcel.weightKg} kg ·{' '}
                          <strong>{parcel.status}</strong>
                        </div>
                      </div>
                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAdvanceParcel(parcel)}
                        >
                          Move → {nextStatus}
                        </button>
                      ) : (
                        <span className="role-chip">Final State</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
