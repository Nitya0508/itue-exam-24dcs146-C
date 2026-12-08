import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const STATUS_OPTIONS = ['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function fetchMyParcels() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) {
          throw new Error('Failed to fetch parcels');
        }

        const data = await res.json();
        if (!cancelled) {
          setParcels(data.parcels || []);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchMyParcels();
    return () => {
      cancelled = true;
    };
  }, [token, logout, navigate]);

  async function handleCancel(trackingId) {
    setActionMessage('');
    const targetParcel = parcels.find((p) => p.trackingId === trackingId);
    if (!targetParcel) return;

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${targetParcel._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Could not cancel parcel');
      }

      // Update single parcel in state from response (no full re-fetch)
      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setActionMessage(`Cancelled parcel ${trackingId}.`);
    } catch (err) {
      setActionMessage(err.message || 'Unable to cancel parcel.');
    }
  }

  // Derived filtered list at render time; full array stays in state
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const activeCount = parcels.filter(
    (p) => p.status !== 'delivered' && p.status !== 'cancelled'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;
  const totalSpend = parcels
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + (p.charge || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">CUSTOMER MANIFEST ARCHIVE</div>
          <h1 className="page-title">My Parcels</h1>
        </div>

        <Link to="/book" className="btn btn-primary">
          + Book New Parcel
        </Link>
      </div>

      {/* Telemetry Summary Strip */}
      <div className="metrics-strip">
        <div className="metric-box">
          <div className="metric-value">{parcels.length}</div>
          <div className="metric-label">Total Shipments</div>
        </div>
        <div className="metric-box">
          <div className="metric-value" style={{ color: 'var(--vermilion)' }}>
            {activeCount}
          </div>
          <div className="metric-label">Active Dispatch</div>
        </div>
        <div className="metric-box">
          <div className="metric-value" style={{ color: 'var(--pine)' }}>
            {deliveredCount}
          </div>
          <div className="metric-label">Delivered</div>
        </div>
        <div className="metric-box">
          <div className="metric-value">₹{totalSpend}</div>
          <div className="metric-label">Active Tariff Total</div>
        </div>
      </div>

      {/* Client-side Filter Toolbar (Dropdown + Synced Pills) */}
      <div className="filter-toolbar">
        <div className="chip-row" style={{ marginTop: 0 }}>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`quick-chip ${statusFilter === opt ? 'active' : ''}`}
              onClick={() => setStatusFilter(opt)}
            >
              {opt}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label className="field-label" htmlFor="status-filter">
            Filter Status
          </label>
          <select
            id="status-filter"
            className="field-select"
            style={{ width: '190px', padding: '8px 12px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionMessage && (
        <div className="alert alert-success" style={{ marginBottom: '18px' }}>
          {actionMessage}
        </div>
      )}

      {loading && (
        <div className="loader-stamp" role="status">
          FETCHING YOUR DISPATCH MANIFESTS...
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="stamp-card" style={{ padding: '36px', textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800 }}>
            No parcels match &ldquo;{statusFilter}&rdquo;
          </div>
          <p style={{ color: 'var(--ink-muted)', marginBottom: '18px' }}>
            {parcels.length === 0
              ? 'Book your first shipment to generate a live waybill.'
              : 'Switch the status filter to view your other shipments.'}
          </p>
          {parcels.length === 0 && (
            <Link to="/book" className="btn btn-primary">
              Book First Parcel
            </Link>
          )}
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              originHub={parcel.originHubId}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
