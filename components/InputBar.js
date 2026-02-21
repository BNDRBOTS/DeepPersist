import { useState, useRef, useEffect } from 'react';

const MODES = [
  { id: 'chat',     icon: '◎', label: 'Chat',             desc: 'Direct reasoning' },
  { id: 'learn',    icon: '◈', label: 'Learn',            desc: 'Socratic step-by-step' },
  { id: 'research', icon: '⬡', label: 'Research',         desc: 'Forensic analysis' },
  { id: 'council',  icon: '◆', label: 'Council',          desc: 'Multi-perspective' },
  { id: 'code',     icon: '{}', label: 'Code',            desc: 'Engineering mode' },
];

const PLACEHOLDERS = {
  chat:     'Ask anything…',
  learn:    'What do you want to master?',
  research: 'Enter a research question…',
  council:  'Get multiple expert perspectives…',
  code:     'Describe the code you need…',
};

export default function InputBar({ value, onChange, onSubmit, loading, mode, setMode, onToggleCanvas }) {
  const [showMenu,   setShowMenu]   = useState(false);
  const [showModes,  setShowModes]  = useState(false);
  const fileRef  = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!loading) inputRef.current?.focus();
  }, [loading]);

  // Close menus on outside click
  useEffect(() => {
    const handler = () => { setShowMenu(false); setShowModes(false); };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!loading && value.trim()) onSubmit();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      onChange(prev => prev + (prev ? '\n' : '') + `[File: ${file.name}]`);
    }
    setShowMenu(false);
  };

  const activeMode = MODES.find(m => m.id === mode) || MODES[0];

  return (
    <div style={{
      borderTop: '1px solid rgba(255,255,255,0.05)',
      padding: '12px 16px 16px',
      background: 'rgba(7,7,15,0.8)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      flexShrink: 0,
    }}>
      {/* Mode indicator pill */}
      {mode !== 'chat' && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '3px 10px', borderRadius: 20,
            background: 'rgba(196,23,94,0.1)',
            border: '1px solid rgba(196,23,94,0.2)',
            fontSize: 11, color: '#f48fb1', fontFamily: 'Geist Mono',
          }}>
            <span>{activeMode.icon}</span>
            <span style={{ letterSpacing: '0.05em' }}>{activeMode.label.toUpperCase()} MODE</span>
          </div>
        </div>
      )}

      <div style={{ maxWidth: 780, margin: '0 auto', position: 'relative' }}>
        <div
          className="focus-magenta"
          style={{
            display: 'flex', alignItems: 'flex-end', gap: 0,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 14,
            transition: 'border-color 0.15s, box-shadow 0.15s',
            padding: '2px 4px',
          }}
        >
          {/* ── LEFT ACTIONS ── */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '8px 4px', gap: 2, flexShrink: 0 }}>

            {/* + Menu */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); setShowModes(false); }}
                style={{
                  width: 30, height: 30, borderRadius: 8, border: 'none', cursor: 'pointer',
                  background: 'none', color: showMenu ? '#c4175e' : '#44445c',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, transition: 'color 0.15s', fontFamily: 'Geist',
                }}
                onMouseEnter={e => { if (!showMenu) e.currentTarget.style.color = '#7878a0'; }}
                onMouseLeave={e => { if (!showMenu) e.currentTarget.style.color = '#44445c'; }}
              >
                +
              </button>
              {showMenu && (
                <div
                  onClick={e => e.stopPropagation()}
                  style={{
                    position: 'absolute', bottom: 'calc(100% + 8px)', left: 0,
                    background: '#0d0d1a', border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 10, overflow: 'hidden',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                    minWidth: 180, zIndex: 100,
                  }}
                >
                  {[
                    { icon: '◎', label: 'Upload file', action: () => fileRef.current?.click() },
                  ].map(item => (
                    <button
                      key={item.label}
                      onClick={item.action}
                      style={{
                        width: '100%', textAlign: 'left', padding: '9px 14px',
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: '#8888a0', fontSize: 13, display: 'flex', gap: 8,
                        fontFamily: 'Geist', transition: 'background 0.1s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#eeeef6'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#8888a0'; }}
                    >
                      <span style={{ color: '#c4175e' }}>{item.icon}</span> {item.label}
                    </button>
                  ))}
                </div>
              )}
              <input ref={fileRef} type="file" style={{ display: 'none' }} onChange={handleFileUpload} />
            </div>

            {/* Mode selector */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowModes(!showModes); setShowMenu(false); }}
                style={{
                  padding: '4px 8px', borderRadius: 7,
                  background: showModes ? 'rgba(196,23,94,0.15)' : 'none',
                  border: `1px solid ${showModes ? 'rgba(196,23,94,0.3)' : 'transparent'}`,
                  cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
                  color: mode !== 'chat' ? '#f48fb1' : '#44445c',
                  fontSize: 12, fontFamily: 'Geist', transition: 'all 0.15s',
                }}
                onMouseEnter={e => { if (!showModes) { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#7878a0'; }}}
                onMouseLeave={e => { if (!showModes) { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = mode !== 'chat' ? '#f48fb1' : '#44445c'; }}}
              >
                <span>{activeMode.icon}</span>
                <span>{activeMode.label}</span>
                <span style={{ fontSize: 8 }}>▼</span>
              </button>
              {showModes && (
                <div
                  onClick={e => e.stopPropagation()}
                  style={{
                    position: 'absolute', bottom: 'calc(100% + 8px)', left: 0,
                    background: '#0d0d1a', border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 10, overflow: 'hidden',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
                    minWidth: 200, zIndex: 100,
                  }}
                >
                  {MODES.map(m => (
                    <button
                      key={m.id}
                      onClick={() => { setMode(m.id); setShowModes(false); }}
                      style={{
                        width: '100%', textAlign: 'left', padding: '9px 14px',
                        background: m.id === mode ? 'rgba(196,23,94,0.1)' : 'none',
                        border: 'none', cursor: 'pointer',
                        borderLeft: m.id === mode ? '2px solid #c4175e' : '2px solid transparent',
                        display: 'flex', alignItems: 'center', gap: 10,
                        fontFamily: 'Geist', transition: 'background 0.1s',
                      }}
                      onMouseEnter={e => { if (m.id !== mode) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                      onMouseLeave={e => { if (m.id !== mode) e.currentTarget.style.background = 'none'; }}
                    >
                      <span style={{ color: '#c4175e', width: 16, textAlign: 'center' }}>{m.icon}</span>
                      <div>
                        <div style={{ fontSize: 13, color: '#eeeef6', fontWeight: m.id === mode ? 500 : 400 }}>{m.label}</div>
                        <div style={{ fontSize: 11, color: '#44445c' }}>{m.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── INPUT ── */}
          <textarea
            ref={inputRef}
            id="message-input"
            value={value}
            onChange={(e) => { onChange(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px'; }}
            onKeyDown={handleKeyDown}
            placeholder={PLACEHOLDERS[mode] || PLACEHOLDERS.chat}
            disabled={loading}
            rows={1}
            style={{
              flex: 1, background: 'transparent', border: 'none', outline: 'none',
              color: '#eeeef6', fontFamily: 'Geist', fontSize: 14, lineHeight: 1.6,
              padding: '10px 8px', resize: 'none', overflowY: 'hidden',
              caretColor: '#c4175e', minHeight: 40, maxHeight: 200,
            }}
          />

          {/* ── RIGHT ACTIONS ── */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '8px 6px', gap: 6, flexShrink: 0 }}>

            {/* Canvas toggle */}
            <button
              type="button"
              onClick={onToggleCanvas}
              title="Toggle Code Canvas"
              style={{
                width: 30, height: 30, borderRadius: 8, border: 'none',
                background: 'none', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                color: '#44445c', fontSize: 12, fontFamily: 'Geist Mono',
                transition: 'color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#c4175e'}
              onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
            >
              {'<>'}
            </button>

            {/* Send */}
            <button
              type="button"
              onClick={() => !loading && value.trim() && onSubmit()}
              disabled={loading || !value.trim()}
              style={{
                width: 34, height: 34, borderRadius: 9, border: 'none', cursor: 'pointer',
                background: value.trim() && !loading
                  ? 'linear-gradient(135deg, #c4175e, #7a0d38)'
                  : 'rgba(255,255,255,0.04)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, color: value.trim() && !loading ? 'white' : '#44445c',
                boxShadow: value.trim() && !loading ? '0 0 12px rgba(196,23,94,0.35)' : 'none',
                transition: 'all 0.15s',
              }}
            >
              {loading ? (
                <span style={{ fontSize: 14, color: '#c4175e', animation: 'cursorBlink 1.1s step-end infinite' }}>▌</span>
              ) : '↑'}
            </button>
          </div>
        </div>

        {/* Hint */}
        <div style={{
          display: 'flex', justifyContent: 'center', marginTop: 8,
          gap: 16,
        }}>
          {[['⌘K', 'focus'], ['⇧↵', 'newline'], ['↵', 'send']].map(([key, label]) => (
            <span key={key} style={{ fontSize: 10, color: '#2a2a42', fontFamily: 'Geist Mono', display: 'flex', gap: 4 }}>
              <span style={{ color: '#3c3c58' }}>{key}</span>
              <span>{label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
