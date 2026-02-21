import { useState, useRef, useEffect } from 'react';

const LANGUAGES = ['javascript', 'python', 'typescript', 'go', 'rust', 'sql', 'bash', 'json', 'yaml', 'css'];

export default function CodeCanvas({ isOpen, onClose, initialCode = '', initialLang = 'javascript' }) {
  const [code, setCode]       = useState(initialCode);
  const [lang, setLang]       = useState(initialLang);
  const [output, setOutput]   = useState('');
  const [running, setRunning] = useState(false);
  const [copied,  setCopied]  = useState(false);
  const editorRef = useRef(null);
  const lineCount = code.split('\n').length;

  // Sync when new code is injected from chat
  useEffect(() => {
    if (initialCode && initialCode !== code) setCode(initialCode);
  }, [initialCode]);

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end   = e.target.selectionEnd;
      const next  = code.substring(0, start) + '  ' + code.substring(end);
      setCode(next);
      setTimeout(() => e.target.setSelectionRange(start + 2, start + 2), 0);
    }
  };

  const runCode = async () => {
    if (lang !== 'javascript') {
      setOutput(`[CANVAS] Runtime execution only available for JavaScript.\nOther languages: copy and run locally.`);
      return;
    }
    setRunning(true);
    setOutput('');
    const logs = [];
    const originalLog = console.log;
    console.log = (...args) => {
      logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' '));
    };
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function(code);
      const result = fn();
      if (result !== undefined) logs.push(String(result));
      setOutput(logs.join('\n') || '[OK] No output');
    } catch (err) {
      setOutput(`[ERROR] ${err.message}`);
    } finally {
      console.log = originalLog;
      setRunning(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (!isOpen) return null;

  return (
    <div
      className="animate-slide-up"
      style={{
        width: 480, flexShrink: 0,
        background: '#07070f',
        borderLeft: '1px solid rgba(255,255,255,0.06)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 14px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'rgba(0,0,0,0.3)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, fontFamily: 'Geist Mono', color: '#c4175e', letterSpacing: '0.08em' }}>{'<>'} CANVAS</span>
          <select
            value={lang}
            onChange={e => setLang(e.target.value)}
            style={{
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 6, padding: '2px 8px', color: '#8888a0', fontSize: 11,
              fontFamily: 'Geist Mono', cursor: 'pointer', outline: 'none',
            }}
          >
            {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <CanvasButton onClick={copyCode} active={copied} label={copied ? '✓' : 'COPY'} />
          <CanvasButton onClick={() => setCode('')} label="CLEAR" />
          <CanvasButton
            onClick={runCode}
            label={running ? '...' : '▶ RUN'}
            highlight
            disabled={running}
          />
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#44445c', fontSize: 14, lineHeight: 1, padding: '2px 4px',
            }}
            onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
            onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Editor */}
      <div style={{
        flex: output ? '0 0 60%' : 1,
        display: 'flex', overflow: 'hidden',
        borderBottom: output ? '1px solid rgba(255,255,255,0.05)' : 'none',
      }}>
        {/* Line numbers */}
        <div style={{
          width: 40, flexShrink: 0,
          background: 'rgba(0,0,0,0.2)',
          borderRight: '1px solid rgba(255,255,255,0.04)',
          padding: '14px 0',
          overflowY: 'hidden',
          userSelect: 'none',
        }}>
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i} style={{
              height: '1.6em', lineHeight: '1.6',
              textAlign: 'right', paddingRight: 10,
              fontSize: 12, fontFamily: 'Geist Mono',
              color: '#2a2a42',
            }}>
              {i + 1}
            </div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          ref={editorRef}
          value={code}
          onChange={e => setCode(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          className="code-canvas-editor"
          placeholder={`// Start coding in ${lang}…\n// Code from chat messages will appear here`}
          style={{ padding: '14px 16px', overflowY: 'auto' }}
        />
      </div>

      {/* Output */}
      {output && (
        <div style={{
          flex: 1, overflow: 'auto',
          padding: '12px 16px',
          background: 'rgba(0,0,0,0.4)',
          borderTop: '1px solid rgba(255,255,255,0.05)',
        }}>
          <div style={{
            fontSize: 10, fontFamily: 'Geist Mono', letterSpacing: '0.08em',
            color: '#44445c', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%', display: 'inline-block',
              background: output.startsWith('[ERROR]') ? '#f87171' : '#34d399',
              boxShadow: output.startsWith('[ERROR]') ? '0 0 6px rgba(248,113,113,0.5)' : '0 0 6px rgba(52,211,153,0.5)',
            }} />
            OUTPUT
          </div>
          <pre style={{
            margin: 0, fontSize: 12, fontFamily: 'Geist Mono', lineHeight: 1.65,
            color: output.startsWith('[ERROR]') ? '#f87171' : '#eeeef6',
            whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          }}>
            {output}
          </pre>
        </div>
      )}

      {/* Footer */}
      <div style={{
        padding: '6px 14px',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 10, color: '#2a2a42', fontFamily: 'Geist Mono' }}>
          {lineCount} lines · {code.length} chars
        </span>
        <span style={{ fontSize: 10, color: '#2a2a42', fontFamily: 'Geist Mono' }}>
          {lang}
        </span>
      </div>
    </div>
  );
}

function CanvasButton({ onClick, label, highlight, disabled, active }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '3px 10px', borderRadius: 6, fontSize: 11,
        fontFamily: 'Geist Mono', letterSpacing: '0.06em',
        cursor: disabled ? 'not-allowed' : 'pointer',
        background: highlight
          ? 'rgba(196,23,94,0.2)'
          : active
          ? 'rgba(52,211,153,0.1)'
          : 'rgba(255,255,255,0.04)',
        border: `1px solid ${highlight ? 'rgba(196,23,94,0.35)' : active ? 'rgba(52,211,153,0.3)' : 'rgba(255,255,255,0.07)'}`,
        color: highlight ? '#f48fb1' : active ? '#34d399' : '#7878a0',
        transition: 'all 0.15s',
        opacity: disabled ? 0.5 : 1,
      }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.opacity = '0.8'; }}}
      onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
    >
      {label}
    </button>
  );
}
