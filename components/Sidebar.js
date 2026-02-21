import { useState } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';

const APPS = [
  { id: 'tasks',   icon: '⬡', label: 'Tasks' },
  { id: 'health',  icon: '◈', label: 'Health' },
  { id: 'finance', icon: '◆', label: 'Finance' },
];

export default function Sidebar({
  isOpen, pinnedChats, setPinnedChats,
  tabs, setTabs, activeTab, setActiveTab,
  onNewChat
}) {
  const [collapsed, setCollapsed] = useState({ apps: false, pinned: false, tabs: false });

  const toggle = (section) => setCollapsed(p => ({ ...p, [section]: !p[section] }));

  const removePin = (id) => {
    const next = pinnedChats.filter(c => c.id !== id);
    setPinnedChats(next);
    localStorage.setItem('pinnedChats', JSON.stringify(next));
  };

  const addTab = () => {
    const t = { id: Date.now().toString(), name: 'New Chat' };
    setTabs(prev => [...prev, t]);
    setActiveTab(t.id);
    onNewChat?.();
  };

  const removeTab = (id, e) => {
    e.stopPropagation();
    const next = tabs.filter(t => t.id !== id);
    setTabs(next);
    if (activeTab === id) setActiveTab(next[next.length - 1]?.id || 'main');
  };

  const renameTab = (id) => {
    const name = prompt('Rename tab:');
    if (name?.trim()) setTabs(prev => prev.map(t => t.id === id ? { ...t, name } : t));
  };

  return (
    <aside
      className="sidebar-transition flex-shrink-0 overflow-hidden flex flex-col"
      style={{
        width: isOpen ? '260px' : '0px',
        background: 'linear-gradient(180deg, #0a0a14 0%, #070710 100%)',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      <div className="flex flex-col h-full" style={{ width: '260px' }}>

        {/* ── LOGO ───────────────────────────────────── */}
        <div className="flex items-center gap-3 px-5 py-5 flex-shrink-0">
          <div style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'linear-gradient(135deg, #c4175e, #7a0d38)',
            boxShadow: '0 0 14px rgba(196,23,94,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 700, color: 'white', fontFamily: 'Geist Mono',
          }}>
            DS
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#eeeef6', letterSpacing: '-0.01em' }}>DeepSeek</div>
            <div style={{ fontSize: 10, color: '#44445c', fontFamily: 'Geist Mono', letterSpacing: '0.08em' }}>VOID EDITION</div>
          </div>
        </div>

        {/* ── NEW CHAT ───────────────────────────────── */}
        <div className="px-3 mb-3 flex-shrink-0">
          <button
            onClick={addTab}
            style={{
              width: '100%', padding: '8px 12px',
              background: 'rgba(196,23,94,0.1)',
              border: '1px solid rgba(196,23,94,0.2)',
              borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8,
              color: '#f48fb1', fontSize: 13, cursor: 'pointer', fontFamily: 'Geist',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(196,23,94,0.18)'; e.currentTarget.style.borderColor = 'rgba(196,23,94,0.35)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(196,23,94,0.1)';  e.currentTarget.style.borderColor = 'rgba(196,23,94,0.2)';  }}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>
            <span>New Chat</span>
          </button>
        </div>

        {/* ── SCROLL AREA ────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-3 space-y-1">

          {/* Apps */}
          <SidebarSection label="APPS" open={!collapsed.apps} onToggle={() => toggle('apps')}>
            {APPS.map(app => (
              <button key={app.id} className="sidebar-item group">
                <span style={{ fontSize: 12, color: '#c4175e', width: 16, textAlign: 'center' }}>{app.icon}</span>
                <span>{app.label}</span>
              </button>
            ))}
          </SidebarSection>

          {/* Pinned */}
          {pinnedChats.length > 0 && (
            <SidebarSection label="PINNED" open={!collapsed.pinned} onToggle={() => toggle('pinned')}>
              {pinnedChats.map(chat => (
                <div key={chat.id} className="group flex items-center justify-between sidebar-item">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span style={{ color: '#c4175e', fontSize: 11 }}>⊕</span>
                    <span className="truncate text-xs">{chat.title}</span>
                  </div>
                  <button
                    onClick={() => removePin(chat.id)}
                    style={{ color: '#44445c', fontSize: 11, opacity: 0, transition: 'opacity 0.15s', flexShrink: 0 }}
                    className="group-hover:opacity-100 ml-1"
                    onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                    onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </SidebarSection>
          )}

          {/* Chats / Tabs */}
          <SidebarSection
            label="CHATS"
            open={!collapsed.tabs}
            onToggle={() => toggle('tabs')}
            action={<button onClick={addTab} style={{ color: '#44445c', fontSize: 14, lineHeight: 1 }}
              onMouseEnter={e => e.currentTarget.style.color = '#c4175e'}
              onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
            >+</button>}
          >
            {tabs.map(tab => (
              <div
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                onDoubleClick={() => renameTab(tab.id)}
                className={`group flex items-center justify-between sidebar-item ${activeTab === tab.id ? 'active' : ''}`}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span style={{ fontSize: 10, color: activeTab === tab.id ? '#c4175e' : '#44445c' }}>◉</span>
                  <span className="truncate text-xs">{tab.name}</span>
                </div>
                {tabs.length > 1 && (
                  <button
                    onClick={(e) => removeTab(tab.id, e)}
                    style={{ color: '#44445c', fontSize: 11, opacity: 0, transition: 'opacity 0.15s', flexShrink: 0 }}
                    className="group-hover:opacity-100 ml-1"
                    onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
                    onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
                  >✕</button>
                )}
              </div>
            ))}
          </SidebarSection>
        </div>

        {/* ── FOOTER ─────────────────────────────────── */}
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.05)',
          padding: '12px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: '#34d399', boxShadow: '0 0 6px rgba(52,211,153,0.5)',
            }} />
            <span style={{ fontSize: 11, color: '#44445c', fontFamily: 'Geist Mono' }}>CONNECTED</span>
          </div>
          <a
            href="/api/health"
            target="_blank"
            style={{ fontSize: 10, color: '#44445c', fontFamily: 'Geist Mono', textDecoration: 'none' }}
            onMouseEnter={e => e.currentTarget.style.color = '#c4175e'}
            onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
          >
            HEALTH ↗
          </a>
        </div>
      </div>
    </aside>
  );
}

function SidebarSection({ label, open, onToggle, children, action }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '4px 6px', marginBottom: 2,
      }}>
        <button
          onClick={onToggle}
          style={{
            fontSize: 10, fontWeight: 600, letterSpacing: '0.1em',
            color: '#44445c', fontFamily: 'Geist Mono', background: 'none',
            border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
          }}
        >
          <span style={{ fontSize: 8, transform: open ? 'rotate(0deg)' : 'rotate(-90deg)', display: 'inline-block', transition: 'transform 0.15s' }}>▼</span>
          {label}
        </button>
        {action}
      </div>
      {open && <div>{children}</div>}
    </div>
  );
}
