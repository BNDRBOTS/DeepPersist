import { useState } from 'react';

const STATUS = { idle: 'idle', running: 'running', success: 'success', error: 'error' };

export default function DeployPanel({ isOpen, onClose }) {
  const [gitStatus,     setGitStatus]     = useState(STATUS.idle);
  const [vercelStatus,  setVercelStatus]  = useState(STATUS.idle);
  const [gitResult,     setGitResult]     = useState(null);
  const [vercelResult,  setVercelResult]  = useState(null);
  const [commitMsg,     setCommitMsg]     = useState('');
  const [filePath,      setFilePath]      = useState('');
  const [fileContent,   setFileContent]   = useState('');
  const [log,           setLog]           = useState([]);
  const [activeTab,     setActiveTab]     = useState('github');

  const addLog = (msg, type = 'info') => {
    setLog(prev => [...prev, { msg, type, ts: new Date().toLocaleTimeString() }]);
  };

  const pushToGitHub = async () => {
    if (!filePath.trim() || !fileContent.trim()) {
      addLog('File path and content are required', 'error');
      return;
    }
    setGitStatus(STATUS.running);
    setGitResult(null);
    addLog(`Pushing ${filePath} to GitHub…`);

    try {
      const res  = await fetch('/api/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action:        'github-push',
          file:          filePath,
          content:       fileContent,
          commitMessage: commitMsg || `update: ${filePath}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'GitHub push failed');
      setGitStatus(STATUS.success);
      setGitResult(data);
      addLog(`✓ Committed ${data.commit?.substring(0, 8)} — ${filePath}`, 'success');
    } catch (e) {
      setGitStatus(STATUS.error);
      addLog(`✕ GitHub: ${e.message}`, 'error');
    }
  };

  const triggerVercel = async () => {
    setVercelStatus(STATUS.running);
    setVercelResult(null);
    addLog('Triggering Vercel deployment…');

    try {
      const res  = await fetch('/api/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'vercel-deploy' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Vercel deploy failed');
      setVercelStatus(STATUS.success);
      setVercelResult(data);
      addLog(`✓ Deploy triggered — ${data.deploymentId}`, 'success');
      addLog(`↗ ${data.url}`, 'link');
    } catch (e) {
      setVercelStatus(STATUS.error);
      addLog(`✕ Vercel: ${e.message}`, 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="animate-slide-up"
      style={{
        position: 'fixed', right: 0, top: 0, bottom: 0,
        width: 380, zIndex: 300,
        background: 'rgba(8,8,18,0.97)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderLeft: '1px solid rgba(255,255,255,0.07)',
        boxShadow: '-8px 0 40px rgba(0,0,0,0.7)',
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#eeeef6' }}>Deploy</span>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <StatusDot status={vercelStatus} />
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#44445c', fontSize: 16 }}
            onMouseEnter={e => e.currentTarget.style.color = '#eeeef6'}
            onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
          >✕</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.05)', flexShrink: 0 }}>
        {['github', 'vercel', 'log'].map(t => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            style={{
              flex: 1, padding: '10px', fontSize: 11,
              fontFamily: 'Geist Mono', letterSpacing: '0.06em',
              background: 'none', border: 'none', cursor: 'pointer',
              color: activeTab === t ? '#eeeef6' : '#44445c',
              borderBottom: `2px solid ${activeTab === t ? '#c4175e' : 'transparent'}`,
              transition: 'all 0.15s',
            }}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>

        {/* GitHub Tab */}
        {activeTab === 'github' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <DeployInput label="FILE PATH" placeholder="pages/index.js" value={filePath} onChange={setFilePath} />
            <div>
              <div style={labelStyle}>FILE CONTENT</div>
              <textarea
                value={fileContent}
                onChange={e => setFileContent(e.target.value)}
                placeholder="Paste file content here…"
                style={{
                  ...inputStyle, height: 140, resize: 'vertical',
                  fontFamily: 'Geist Mono', fontSize: 12,
                }}
              />
            </div>
            <DeployInput label="COMMIT MESSAGE" placeholder="chore: update component" value={commitMsg} onChange={setCommitMsg} />

            <button
              onClick={pushToGitHub}
              disabled={gitStatus === STATUS.running}
              style={deployBtnStyle(gitStatus)}
            >
              <StatusDot status={gitStatus} />
              {gitStatus === STATUS.running ? 'Pushing…' : gitStatus === STATUS.success ? '✓ Pushed' : 'Push to GitHub'}
            </button>

            {gitResult?.url && (
              <a href={gitResult.url} target="_blank" rel="noreferrer"
                style={{ fontSize: 11, color: '#c4175e', fontFamily: 'Geist Mono', textDecoration: 'none' }}>
                ↗ {gitResult.url}
              </a>
            )}
          </div>
        )}

        {/* Vercel Tab */}
        {activeTab === 'vercel' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{
              padding: '12px 14px', borderRadius: 10,
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}>
              <div style={{ fontSize: 11, color: '#44445c', marginBottom: 4, fontFamily: 'Geist Mono' }}>ABOUT</div>
              <p style={{ margin: 0, fontSize: 12, color: '#7878a0', lineHeight: 1.65 }}>
                Triggers a production deployment on Vercel from the current HEAD of your GitHub branch.
                Configure <code style={{ color: '#f48fb1' }}>VERCEL_TOKEN</code>, <code style={{ color: '#f48fb1' }}>VERCEL_PROJECT_ID</code> in your env.
              </p>
            </div>

            <button
              onClick={triggerVercel}
              disabled={vercelStatus === STATUS.running}
              style={deployBtnStyle(vercelStatus)}
            >
              <StatusDot status={vercelStatus} />
              {vercelStatus === STATUS.running ? 'Deploying…' : vercelStatus === STATUS.success ? '✓ Deployed' : '▶ Deploy to Vercel'}
            </button>

            {vercelResult?.url && (
              <a href={vercelResult.url} target="_blank" rel="noreferrer"
                style={{ fontSize: 11, color: '#c4175e', fontFamily: 'Geist Mono', textDecoration: 'none' }}>
                ↗ {vercelResult.url}
              </a>
            )}
          </div>
        )}

        {/* Log Tab */}
        {activeTab === 'log' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 10, color: '#44445c', fontFamily: 'Geist Mono', letterSpacing: '0.08em' }}>ACTIVITY LOG</span>
              <button onClick={() => setLog([])} style={{ fontSize: 10, color: '#44445c', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'Geist Mono' }}>CLEAR</button>
            </div>
            {log.length === 0 ? (
              <p style={{ fontSize: 12, color: '#2a2a42', fontFamily: 'Geist Mono' }}>No activity yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {log.map((entry, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, fontSize: 11, fontFamily: 'Geist Mono' }}>
                    <span style={{ color: '#2a2a42', flexShrink: 0 }}>{entry.ts}</span>
                    <span style={{
                      color: entry.type === 'error' ? '#f87171' : entry.type === 'success' ? '#34d399' : entry.type === 'link' ? '#c4175e' : '#7878a0'
                    }}>
                      {entry.msg}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function StatusDot({ status }) {
  return (
    <span className={`deploy-status-dot ${status}`} />
  );
}

function DeployInput({ label, placeholder, value, onChange }) {
  return (
    <div>
      <div style={labelStyle}>{label}</div>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={inputStyle}
      />
    </div>
  );
}

const labelStyle = { fontSize: 10, fontFamily: 'Geist Mono', letterSpacing: '0.08em', color: '#44445c', marginBottom: 5 };
const inputStyle = {
  width: '100%', background: 'rgba(255,255,255,0.03)',
  border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8,
  padding: '8px 12px', color: '#eeeef6', fontFamily: 'Geist', fontSize: 13,
  outline: 'none', display: 'block', boxSizing: 'border-box',
};
const deployBtnStyle = (status) => ({
  width: '100%', padding: '10px 16px',
  background: status === STATUS.success
    ? 'rgba(52,211,153,0.15)'
    : status === STATUS.error
    ? 'rgba(248,113,113,0.15)'
    : 'rgba(196,23,94,0.15)',
  border: `1px solid ${status === STATUS.success ? 'rgba(52,211,153,0.3)' : status === STATUS.error ? 'rgba(248,113,113,0.3)' : 'rgba(196,23,94,0.3)'}`,
  borderRadius: 10, cursor: status === 'running' ? 'wait' : 'pointer',
  color: status === STATUS.success ? '#34d399' : status === STATUS.error ? '#f87171' : '#f48fb1',
  fontFamily: 'Geist', fontSize: 13, fontWeight: 500,
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  transition: 'all 0.15s',
  opacity: status === 'running' ? 0.7 : 1,
});
