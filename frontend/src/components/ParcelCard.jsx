/* Strict non-blue status color map */
const STATUS_COLOR_MAP = {
  booked: {
    bg: '#FEF3C7',
    text: '#92400E',
    border: '#D97706',
    dot: '#D97706',
    label: 'Booked',
  },
  'in-transit': {
    bg: '#FFEDD5',
    text: '#9A3412',
    border: '#EA580C',
    dot: '#EA580C',
    label: 'In Transit',
  },
  'out-for-delivery': {
    bg: '#FCE7F3',
    text: '#831843',
    border: '#BE185D',
    dot: '#BE185D',
    label: 'Out for Delivery',
  },
  delivered: {
    bg: '#DCFCE7',
    text: '#14532D',
    border: '#16A34A',
    dot: '#16A34A',
    label: 'Delivered',
  },
  cancelled: {
    bg: '#E7E5E4',
    text: '#44403C',
    border: '#78716C',
    dot: '#78716C',
    label: 'Cancelled',
  },
};

const FLOW_STEPS = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

function buildBarcodeBars(seedText) {
  const str = String(seedText || 'SWIFTPARCEL');
  const bars = [];
  let x = 0;
  for (let i = 0; i < 22; i += 1) {
    const code = str.charCodeAt(i % str.length);
    const width = (code % 3) + 1.5;
    const gap = ((code >> 2) % 3) + 1.5;
    bars.push({ x, width });
    x += width + gap;
  }
  return { bars, totalWidth: x };
}

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHub,
}) {
  const statusStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;
  const activeStepIndex = FLOW_STEPS.indexOf(status);
  const { bars, totalWidth } = buildBarcodeBars(trackingId);

  return (
    <article className="parcel-card">
      {/* Header Row: Tracking ID & Status Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '0.12em',
              color: 'var(--ink-muted)',
              marginBottom: '2px',
            }}
          >
            Waybill Tracking ID
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '15px',
              fontWeight: 700,
              letterSpacing: '0.02em',
            }}
          >
            {trackingId}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {serviceType === 'express' && <span className="express-stamp">EXPRESS</span>}

          <span
            className="status-pill"
            style={{
              backgroundColor: statusStyle.bg,
              color: statusStyle.text,
              borderColor: statusStyle.border,
            }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: statusStyle.dot,
              }}
            />
            {status}
          </span>
        </div>
      </div>

      {/* Route Banner */}
      <div
        style={{
          background: 'var(--bg-paper)',
          border: '1.5px solid var(--border)',
          borderRadius: '8px',
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
            ORIGIN HUB
          </div>
          <div style={{ fontWeight: 700, fontSize: '14px' }}>
            {originHub?.city ? `${originHub.city}` : 'Regional Hub'}
          </div>
        </div>

        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: 'var(--vermilion)',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            fontWeight: 700,
          }}
        >
          <span style={{ flex: 1, height: '2px', borderTop: '2px dashed var(--border-soft)' }} />
          <span>&#10140;</span>
          <span style={{ flex: 1, height: '2px', borderTop: '2px dashed var(--border-soft)' }} />
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--ink-muted)' }}>
            DESTINATION
          </div>
          <div style={{ fontWeight: 800, fontSize: '16px', fontFamily: 'var(--font-display)' }}>
            {destinationCity}
          </div>
        </div>
      </div>

      {/* Journey Step Progress Bar */}
      {status !== 'cancelled' ? (
        <div>
          <div className="journey-track" aria-label="Delivery progress">
            {FLOW_STEPS.map((step, idx) => {
              const reached = activeStepIndex >= idx;
              const isDelivered = status === 'delivered';
              return (
                <div
                  key={step}
                  className={`journey-step ${
                    reached ? (isDelivered ? 'delivered' : 'done') : ''
                  }`}
                  title={step}
                />
              );
            })}
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '5px',
              fontFamily: 'var(--font-mono)',
              fontSize: '9px',
              textTransform: 'uppercase',
              color: 'var(--ink-soft)',
            }}
          >
            <span>Booked</span>
            <span>Transit</span>
            <span>Out</span>
            <span>Delivered</span>
          </div>
        </div>
      ) : (
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: '#575049',
            background: '#E7E5E4',
            padding: '6px 10px',
            borderRadius: '6px',
            border: '1px dashed #78716C',
          }}
        >
          DISPATCH VOIDED · PARCEL CANCELLED
        </div>
      )}

      {/* Specs Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '10px',
          paddingTop: '4px',
        }}
      >
        <div>
          <div className="field-label">Weight</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '15px' }}>
            {weightKg} kg
          </div>
        </div>
        <div>
          <div className="field-label">Service</div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: '14px',
              textTransform: 'capitalize',
            }}
          >
            {serviceType}
          </div>
        </div>
        <div>
          <div className="field-label">Charge</div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '18px',
              color: 'var(--vermilion)',
            }}
          >
            ₹{charge}
          </div>
        </div>
      </div>

      {/* Footer: Mini Barcode + Optional Cancel Button */}
      <div
        style={{
          borderTop: '2px dashed var(--border-soft)',
          paddingTop: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <svg
          width="110"
          height="24"
          viewBox={`0 0 ${totalWidth} 24`}
          aria-hidden="true"
          style={{ opacity: 0.85 }}
        >
          {bars.map((bar, idx) => (
            <rect
              key={idx}
              x={bar.x}
              y="0"
              width={bar.width}
              height="24"
              fill="#17120E"
            />
          ))}
        </svg>

        {status === 'booked' && (
          <button
            type="button"
            onClick={() => onCancel(trackingId)}
            className="btn btn-danger btn-sm"
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
