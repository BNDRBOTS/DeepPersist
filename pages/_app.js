import { useState, useEffect } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import Sidebar from '../components/Sidebar';
import '../styles/globals.css';

export default function MyApp({ Component, pageProps }) {
  const [sidebarOpen,  setSidebarOpen]  = useState(true);
  const [pinnedChats,  setPinnedChats]  = useState([]);
  const [tabs,         setTabs]         = useState([{ id: 'main', name: 'Chat' }]);
  const [activeTab,    setActiveTab]    = useState('main');
  const [chatHistory,  setChatHistory]  = useState({}); // tabId → messages

  // Hotkeys
  useHotkeys('meta+shift+s', () => setSidebarOpen(p => !p));
  useHotkeys('meta+k',       () => document.getElementById('message-input')?.focus());

  // Load pinned from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('pinnedChats');
      if (saved) setPinnedChats(JSON.parse(saved));
    } catch (_) {}
  }, []);

  const handleNewChat = () => {
    // New tab gets empty history
  };

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      background: 'var(--void-bg)',
      overflow: 'hidden',
    }}>
      {/* Scan line overlay — subtle depth effect */}
      <div className="scan-overlay" />

      <Sidebar
        isOpen={sidebarOpen}
        pinnedChats={pinnedChats}
        setPinnedChats={setPinnedChats}
        tabs={tabs}
        setTabs={setTabs}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onNewChat={handleNewChat}
      />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Sidebar toggle button */}
        <button
          onClick={() => setSidebarOpen(p => !p)}
          style={{
            position: 'absolute', left: sidebarOpen ? 236 : 8, top: 12,
            zIndex: 50, width: 26, height: 26, borderRadius: 7,
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.07)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#44445c', fontSize: 10, transition: 'left 0.28s cubic-bezier(0.4,0,0.2,1), color 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#c4175e'}
          onMouseLeave={e => e.currentTarget.style.color = '#44445c'}
          title={`${sidebarOpen ? 'Close' : 'Open'} sidebar (⌘⇧S)`}
        >
          {sidebarOpen ? '◀' : '▶'}
        </button>

        <Component
          {...pageProps}
          pinnedChats={pinnedChats}
          setPinnedChats={setPinnedChats}
          activeTab={activeTab}
          tabs={tabs}
        />
      </main>
    </div>
  );
}
