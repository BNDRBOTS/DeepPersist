import { useState } from 'react';

const MODELS = [
  { id: 'deepseek-chat',    label: 'DeepSeek Chat',    note: 'Fast · General' },
  { id: 'deepseek-coder',   label: 'DeepSeek Coder',   note: 'Code · Precision' },
  { id: 'deepseek-reasoner',label: 'DeepSeek Reasoner',note: 'Slow · Maximum depth' },
];

export default function ModelSelector({ model, setModel, temperature, setTemperature, structuredMode, setStructuredMode }) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '6px 12px', borderRadius: 9,
          background: open ? 'rgba(196,23,94,0.1)' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${open ? 'rgba(196,23,94,0.25)' : 'rgba(255,255,255,0.07)'}`,
          cursor: 'pointer', color: '#8888a0', fontSize: 12,
          fontFamily: 'Geist', transition: 'all 0.15s',
        }}
        onMouseEnter={e => { if (!open) { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#eeeef6'; }}}
        onMouseLeave={e => { if (!open) { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.color = '#8888a0'; }}}
      >
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', display: 'inline-block', boxShadow: '0 0 6px rgba(52,211,153,0.6)' }} />
        <span>{MODELS.find(m => m.id === model)?.label || 'Model'}</span>
        <span style={{ fontSize: 8 }}>▼</span>
      </button>

      {open && (
        <div
          onClick={e => e.stopPropagation()}
          style={{
            position: 'absolute', top: 'calc(100% + 8px)', right: 0,
            background: '#0c0c1a', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12, padding: '4px 0', boxShadow: '0 12px 40px rgba(0,0,0,0.7)',
            minWidth: 280, zIndex: 200,
          }}
        >
          <div style={{ padding: '8px 14px 6px', fontSize: 10, color: '#44445c', fontFamily: 'Geist Mono', letterSpacing: '0.08em' }}>
            MODEL
          </div>
          {MODELS.map(m => (
            <button
              key={m.id}
              onClick={() => setModel(m.id)}
              style={{
                width: '100%', textAlign: 'left', padding: '9px 14px',
                background: m.id === model ? 'rgba(196,23,94,0.1)' : 'none',
                borderLeft: `2px solid ${m.id === model ? '#c4175e' : 'transparent'}`,
                border: 'none', cursor: 'pointer', fontFamily: 'Geist',
                display: 'flex', alignItems: 'center', gap: 10,
                transition: 'background 0.1s',
              }}
              onMouseEnter={e => { if (m.id !== model) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
              onMouseLeave={e => { if (m.id !== model) e.currentTarget.style.background = 'none'; }}
            >
              <div>
                <div style={{ fontSize: 13, color: '#eeeef6', fontWeight: m.id === model ? 500 : 400 }}>{m.label}</div>
                <div style={{ fontSize: 11, color: '#44445c' }}>{m.note}</div>
              </div>
              {m.id === model && <span style={{ marginLeft: 'auto', color: '#c4175e', fontSize: 12 }}>◆</span>}
            </button>
          ))}

          <div style={{ height: 1, background: 'rgba(255,255,255,0.05)', margin: '6px 14px' }} />

          {/* Temperature */}
          <div style={{ padding: '8px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 11, color: '#7878a0', fontFamily: 'Geist Mono', letterSpacing: '0.06em' }}>TEMPERATURE</span>
              <span style={{ fontSize: 11, fontFamily: 'Geist Mono', color: temperature === 0 ? '#34d399' : temperature > 0.6 ? '#f48fb1' : '#7878a0' }}>
                {temperature.toFixed(2)} {temperature === 0 ? '· deterministic' : temperature > 0.6 ? '· creative' : '· balanced'}
              </span>
            </div>
            <input
              type="range" min="0" max="1" step="0.05" value={temperature}
              onChange={e => setTemperature(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#c4175e' }}
            />
          </div>

          {/* Toggles */}
          <div style={{ padding: '4px 14px 10px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <ToggleRow
              label="Structured Output"
              hint="Force JSON response"
              checked={structuredMode}
              onChange={setStructuredMode}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
      <div>
        <div style={{ fontSize: 13, color: '#eeeef6' }}>{label}</div>
        {hint && <div style={{ fontSize: 11, color: '#44445c' }}>{hint}</div>}
      </div>
      <div
        onClick={() => onChange(!checked)}
        style={{
          width: 36, height: 20, borderRadius: 10, position: 'relative',
          background: checked ? '#c4175e' : 'rgba(255,255,255,0.08)',
          border: `1px solid ${checked ? 'rgba(196,23,94,0.4)' : 'rgba(255,255,255,0.1)'}`,
          boxShadow: checked ? '0 0 8px rgba(196,23,94,0.4)' : 'none',
          transition: 'all 0.2s', cursor: 'pointer', flexShrink: 0,
        }}
      >
        <div style={{
          width: 14, height: 14, borderRadius: 7, background: 'white',
          position: 'absolute', top: 2, left: checked ? 18 : 2,
          transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
        }} />
      </div>
    </label>
  );
}
