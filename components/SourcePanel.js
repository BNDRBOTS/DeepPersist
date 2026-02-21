export default function SourcePanel({ highlight, onClose }) {
  const typeConfig = {
    person:  { icon: '◎', label: 'PERSON',       color: '#c4a8f8' },
    product: { icon: '◆', label: 'PRODUCT',       color: '#f48fb1' },
    org:     { icon: '⬡', label: 'ORGANIZATION',  color: '#7ab8f8' },
  };
  const cfg = typeConfig[highlight.type] || typeConfig.product;

  return (
    <div
      className="animate-slide-up"
      style={{
        position: 'fixed', right: 0, top: 0, bottom: 0,
        width: 320, zIndex: 300,
        background: 'rgba(10,10,20,0.95)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderLeft: '1px solid rgba(255,255,255,0.07)',
        boxShadow: '-8px 0 32px rgba(0,0,0,0.6)',
        display: 'flex', flexDirection: 'column',
        overflowY: 'auto',
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 14, color: cfg.color }}>{cfg.icon}</span>
          <span style={{ fontSize: 10, fontFamily: 'Geist Mono', letterSpacing: '0.1em', color: '#44445c' }}>{cfg.label}</span>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: '#44445c', fontSize: 16, lineHeight: 1,
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#eeeef6'}
          onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
        >
          ✕
        </button>
      </div>

      {/* Entity name */}
      <div style={{ padding: '20px 20px 16px' }}>
        <div style={{
          fontSize: 22, fontWeight: 700, color: '#eeeef6',
          letterSpacing: '-0.02em', marginBottom: 4,
        }}>
          {highlight.text}
        </div>
        <div style={{ fontSize: 12, color: cfg.color, fontFamily: 'Geist Mono' }}>
          {cfg.label}
        </div>
      </div>

      {/* Cards */}
      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>

        <InfoCard title="CONTEXT">
          <p style={{ margin: 0, fontSize: 13, color: '#7878a0', lineHeight: 1.6 }}>
            Mentioned in this conversation.
          </p>
        </InfoCard>

        <InfoCard title="QUICK ACTIONS">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              `Tell me more about ${highlight.text}`,
              `What's the latest news on ${highlight.text}?`,
              `Explain ${highlight.text} in context`,
            ].map(q => (
              <button
                key={q}
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    const input = document.getElementById('message-input');
                    if (input) input.value = q;
                  }
                }}
                style={{
                  background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 7, padding: '8px 10px', cursor: 'pointer',
                  textAlign: 'left', fontSize: 12, color: '#7878a0',
                  fontFamily: 'Geist', transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(196,23,94,0.08)'; e.currentTarget.style.borderColor = 'rgba(196,23,94,0.2)'; e.currentTarget.style.color = '#f48fb1'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#7878a0'; }}
              >
                → {q}
              </button>
            ))}
          </div>
        </InfoCard>
      </div>
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.025)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 10, padding: '12px 14px',
    }}>
      <div style={{ fontSize: 10, fontFamily: 'Geist Mono', letterSpacing: '0.1em', color: '#44445c', marginBottom: 8 }}>
        {title}
      </div>
      {children}
    </div>
  );
}
