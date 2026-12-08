import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [cacheTag, setCacheTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    let cancelled = false;

    async function loadAgentWorkspace() {
      setLoading(true);
      setError('');
      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/hubs`),
          fetch(`${API_URL}/api/v1/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const xCache = hubsRes.headers.get('X-Cache');
        const hubsData = await hubsRes.json();
        const parcelsData = await parcelsRes.json();

        if (!cancelled) {
          if (xCache) setCacheTag(xCache);
          setHubs(hubsData.hubs || []);
          setParcels(parcelsData.parcels || []);
        }
      } catch {
        if (!cancelled) setError('Unable to load agent dispatch console.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAgentWorkspace();
    return () => {
      cancelled = true;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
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

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">LAZY-LOADED OPERATIONS CONSOLE</div>
          <h1 className="page-title">Agent Dispatch Terminal</h1>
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
        <div className="loader-stamp">Loading live hub &amp; parcel queues...</div>
      ) : (
        <div className="agent-grid">
          {/* Hub Operational Matrix */}
          <section className="stamp-card" style={{ padding: '22px' }}>
            <div className="eyebrow">NODE-CACHE CONTROL</div>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px' }}>
              Regional Hubs
            </h2>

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

          {/* Parcel Status Updates */}
          <section className="stamp-card" style={{ padding: '22px' }}>
            <div className="eyebrow">FORWARD-ONLY STATUS PIPELINE</div>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 14px' }}>
              Active Parcel Status Updates
            </h2>

            {parcels.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>
                No parcels booked yet. Status update controls appear here once customers book parcels.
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
                          {parcel.trackingId}
                        </div>
                        <div style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                          → {parcel.destinationCity} · {parcel.weightKg} kg ·{' '}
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
        </div>
      )}
    </div>
  );
}
