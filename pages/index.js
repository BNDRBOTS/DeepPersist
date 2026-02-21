import { useState, useRef, useEffect, useCallback } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import MessageList   from '../components/MessageList';
import InputBar      from '../components/InputBar';
import ModelSelector from '../components/ModelSelector';
import CodeCanvas    from '../components/CodeCanvas';
import DeployPanel   from '../components/DeployPanel';
import { StateMachine, State, FlowName } from '../lib/stateMachineClient';

const USER_ID = typeof window !== 'undefined'
  ? (localStorage.getItem('void_user_id') || (() => {
      const id = `user_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('void_user_id', id);
      return id;
    })())
  : 'anonymous';

export default function Home({ pinnedChats, setPinnedChats, activeTab }) {
  const [messages,       setMessages]       = useState([]);
  const [input,          setInput]          = useState('');
  const [mode,           setMode]           = useState(FlowName.CHAT);
  const [model,          setModel]          = useState('deepseek-reasoner');
  const [temperature,    setTemperature]    = useState(0.6);
  const [structuredMode, setStructuredMode] = useState(false);
  const [canvasOpen,     setCanvasOpen]     = useState(false);
  const [canvasCode,     setCanvasCode]     = useState('');
  const [canvasLang,     setCanvasLang]     = useState('javascript');
  const [deployOpen,     setDeployOpen]     = useState(false);
  const [trackerStats,   setTrackerStats]   = useState(null);
  const [machineState,   setMachineState]   = useState(State.IDLE);

  // Client-side state machine — mirrors the server's flow policy
  const machine = useRef(new StateMachine((t) => setMachineState(t.to)));

  const messagesEndRef = useRef(null);
  const abortRef       = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useHotkeys('meta+k', (e) => { e.preventDefault(); document.getElementById('message-input')?.focus(); });
  useHotkeys('meta+.',  (e) => { e.preventDefault(); setCanvasOpen(p => !p); });
  useHotkeys('meta+shift+d', (e) => { e.preventDefault(); setDeployOpen(p => !p); });
  useHotkeys('escape', () => {
    if (machine.current.isStreaming()) {
      abortRef.current?.abort();
      machine.current.tryTransition('CANCELLED');
    }
  });

  const extractCodeForCanvas = (content) => {
    const match = content.match(/```(\w+)?\n([\s\S]*?)```/);
    if (match) { setCanvasCode(match[2]); setCanvasLang(match[1] || 'javascript'); }
  };

  const sendMessage = useCallback(async () => {
    if (!input.trim() || !machine.current.is(State.IDLE) && !machine.current.is(State.COMPLETE) && !machine.current.is(State.ERROR)) return;

    const text    = input.trim();
    const userMsg = { role: 'user', content: text, timestamp: new Date().toISOString() };

    setInput('');
    setMessages(prev => [...prev, userMsg]);
    machine.current.transition('USER_SUBMITTED');
    machine.current.setFlow(mode);

    const streamId = Date.now();
    setMessages(prev => [...prev, {
      role: 'assistant', content: '', reasoning: '',
      timestamp: new Date().toISOString(), streaming: true, id: streamId,
    }]);

    abortRef.current = new AbortController();

    try {
      const res = await fetch('/api/chat', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map(m => ({ role: m.role, content: m.content })),
          userId: USER_ID, mode, structuredOutput: structuredMode,
        }),
        signal: abortRef.current.signal,
      });

      machine.current.transition('STREAM_STARTED');

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let   buffer  = '';
      let   fullText     = '';
      let   fullReasoning = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          try {
            const parsed = JSON.parse(raw);
            if (parsed.type === 'start' && parsed.stats) setTrackerStats(parsed.stats);
            if (parsed.type === 'reasoning') {
              fullReasoning += parsed.content;
              setMessages(prev => prev.map(m => m.id === streamId ? { ...m, reasoning: fullReasoning } : m));
            }
            if (parsed.type === 'delta') {
              fullText += parsed.content;
              setMessages(prev => prev.map(m => m.id === streamId ? { ...m, content: fullText } : m));
            }
            if (parsed.type === 'slots' && parsed.slots) {
              setTrackerStats(p => p ? { ...p, slotCount: (p.slotCount || 0) + Object.keys(parsed.slots).length } : p);
            }
            if (parsed.type === 'error') {
              fullText = parsed.content;
              setMessages(prev => prev.map(m => m.id === streamId ? { ...m, content: fullText, error: true } : m));
            }
          } catch (_) {}
        }
      }

      setMessages(prev => prev.map(m => m.id === streamId ? { ...m, streaming: false } : m));
      machine.current.transition('STREAM_COMPLETE');

      if (mode === FlowName.CODE || fullText.includes('```')) {
        extractCodeForCanvas(fullText);
        if (mode === FlowName.CODE && !canvasOpen) setCanvasOpen(true);
      }

    } catch (err) {
      if (err.name !== 'AbortError') {
        setMessages(prev => prev.map(m =>
          m.id === streamId ? { ...m, content: `[ERROR] ${err.message}`, error: true, streaming: false } : m
        ));
        machine.current.tryTransition('ERROR_OCCURRED');
      } else {
        setMessages(prev => prev.map(m => m.id === streamId ? { ...m, streaming: false } : m));
      }
    }
  }, [input, messages, mode, structuredMode, canvasOpen]);

  const pinChat = () => {
    if (messages.length < 2) return;
    const pin = { id: Date.now().toString(), title: messages[0]?.content?.substring(0, 35) + '…', timestamp: new Date().toISOString() };
    const updated = [...pinnedChats, pin];
    setPinnedChats(updated);
    localStorage.setItem('pinnedChats', JSON.stringify(updated));
  };

  const loading = machineState === State.PROCESSING || machineState === State.STREAMING;

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden', background: 'var(--void-bg)' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* HEADER */}
        <header style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)',
          background: 'rgba(7,7,15,0.7)', backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)', flexShrink: 0, zIndex: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 13, color: '#eeeef6', fontWeight: 500 }}>
              {activeTab === 'main' ? 'Chat' : activeTab}
            </span>
            {trackerStats && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '2px 8px', borderRadius: 20,
                background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)',
              }}>
                <span style={{ fontSize: 10, color: '#44445c', fontFamily: 'Geist Mono' }}>
                  ⊕ {trackerStats.eventCount} events · {trackerStats.slotCount || 0} slots
                </span>
              </div>
            )}
            {/* State machine indicator */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '2px 8px', borderRadius: 20,
              background: machineState === State.STREAMING ? 'rgba(196,23,94,0.1)' : 'transparent',
              border: `1px solid ${machineState === State.STREAMING ? 'rgba(196,23,94,0.2)' : 'transparent'}`,
            }}>
              <span style={{
                width: 5, height: 5, borderRadius: '50%', display: 'inline-block',
                background: machineState === State.IDLE || machineState === State.COMPLETE ? '#34d399'
                  : machineState === State.STREAMING || machineState === State.PROCESSING ? '#c4175e'
                  : machineState === State.ERROR ? '#f87171' : '#44445c',
                boxShadow: machineState === State.STREAMING ? '0 0 6px rgba(196,23,94,0.6)' : 'none',
                animation: machineState === State.STREAMING ? 'glowPulse 1s ease-in-out infinite' : 'none',
              }} />
              <span style={{ fontSize: 10, color: '#2a2a42', fontFamily: 'Geist Mono' }}>{machineState}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {messages.length > 1 && (
              <button onClick={pinChat} style={headerBtnStyle(false)}
                onMouseEnter={e => applyHover(e, true)} onMouseLeave={e => applyHover(e, false)}>
                ⊕ Pin
              </button>
            )}
            <button onClick={() => setCanvasOpen(p => !p)} style={headerBtnStyle(canvasOpen)}
              onMouseEnter={e => applyHover(e, !canvasOpen)} onMouseLeave={e => applyHover(e, false)}>
              {'<>'} Canvas
            </button>
            <button onClick={() => setDeployOpen(p => !p)} style={headerBtnStyle(deployOpen)}
              onMouseEnter={e => applyHover(e, !deployOpen)} onMouseLeave={e => applyHover(e, false)}>
              ▶ Deploy
            </button>
            <ModelSelector
              model={model} setModel={setModel}
              temperature={temperature} setTemperature={setTemperature}
              structuredMode={structuredMode} setStructuredMode={setStructuredMode}
            />
          </div>
        </header>

        <MessageList messages={messages} loading={loading} messagesEndRef={messagesEndRef} />

        <InputBar
          value={input} onChange={setInput}
          onSubmit={sendMessage} loading={loading}
          mode={mode} setMode={setMode}
          onToggleCanvas={() => setCanvasOpen(p => !p)}
        />
      </div>

      <CodeCanvas
        isOpen={canvasOpen} onClose={() => setCanvasOpen(false)}
        initialCode={canvasCode} initialLang={canvasLang}
      />

      {deployOpen && <DeployPanel isOpen={deployOpen} onClose={() => setDeployOpen(false)} />}
    </div>
  );
}

const headerBtnStyle = (active) => ({
  padding: '5px 10px', borderRadius: 8, fontSize: 12,
  background: active ? 'rgba(196,23,94,0.1)' : 'none',
  border: `1px solid ${active ? 'rgba(196,23,94,0.25)' : 'rgba(255,255,255,0.07)'}`,
  color: active ? '#f48fb1' : '#44445c', cursor: 'pointer',
  fontFamily: 'Geist', transition: 'all 0.15s',
});

const applyHover = (e, on) => {
  e.currentTarget.style.background = on ? 'rgba(196,23,94,0.08)' : '';
  e.currentTarget.style.borderColor = on ? 'rgba(196,23,94,0.2)' : '';
  e.currentTarget.style.color = on ? '#f48fb1' : '';
};
