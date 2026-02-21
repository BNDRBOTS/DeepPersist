import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import SourcePanel from './SourcePanel';

// Entity detection patterns
const ENTITY_PATTERNS = [
  { type: 'product', regex: /\b(DeepSeek|ChatGPT|Perplexity|Claude|Gemini|OpenAI|Anthropic|Mistral)\b/g },
  { type: 'person',  regex: /\b([A-Z][a-z]{1,14} [A-Z][a-z]{1,14})\b/g },
  { type: 'org',     regex: /\b([A-Z][a-zA-Z]{1,20} (?:Inc|Corp|LLC|Ltd|Labs|AI|Technologies))\b/g },
];

function extractEntities(text) {
  const found = new Map();
  for (const { type, regex } of ENTITY_PATTERNS) {
    for (const match of text.matchAll(regex)) {
      if (!found.has(match[0])) found.set(match[0], { text: match[0], type });
    }
  }
  return [...found.values()].slice(0, 8);
}

// DeepSeek Reasoner chain-of-thought block
function ReasoningBlock({ content, streaming }) {
  const [open, setOpen] = useState(false);
  if (!content) return null;
  return (
    <div style={{ marginBottom: 8 }}>
      <button
        onClick={() => setOpen(p => !p)}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'none', border: 'none', cursor: 'pointer', padding: 0,
          fontSize: 11, color: '#44445c', fontFamily: 'Geist Mono', letterSpacing: '0.06em',
        }}
      >
        <span style={{
          width: 5, height: 5, borderRadius: '50%', display: 'inline-block',
          background: streaming ? '#c4175e' : '#44445c',
          boxShadow: streaming ? '0 0 6px rgba(196,23,94,0.6)' : 'none',
        }} />
        {open ? '▲' : '▼'} REASONING {streaming ? '(live)' : `(${content.length}c)`}
      </button>
      {open && (
        <div style={{
          marginTop: 6, padding: '10px 12px', borderRadius: 8,
          background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.05)',
          fontSize: 12, fontFamily: 'Geist Mono', color: '#44445c',
          lineHeight: 1.6, maxHeight: 300, overflowY: 'auto', whiteSpace: 'pre-wrap',
        }}>
          {content}
        </div>
      )}
    </div>
  );
}

function CodeBlock({ children, className }) {
  const [copied, setCopied] = useState(false);
  const code = String(children).replace(/\n$/, '');
  const lang = className?.replace('language-', '') || 'text';

  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div style={{
      position: 'relative',
      borderRadius: 8,
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.07)',
      margin: '10px 0',
    }}>
      {/* Header bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '6px 12px',
        background: 'rgba(0,0,0,0.5)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}>
        <span style={{ fontSize: 11, color: '#44445c', fontFamily: 'Geist Mono', letterSpacing: '0.06em' }}>
          {lang.toUpperCase()}
        </span>
        <button
          onClick={copy}
          style={{
            fontSize: 11, color: copied ? '#34d399' : '#7878a0',
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'Geist Mono', transition: 'color 0.15s',
          }}
        >
          {copied ? '✓ COPIED' : 'COPY'}
        </button>
      </div>
      <pre style={{ margin: 0, padding: '14px 16px', overflowX: 'auto', background: 'rgba(0,0,0,0.45)' }}>
        <code className={className} style={{ fontFamily: 'Geist Mono', fontSize: 13, lineHeight: 1.65 }}>
          {code}
        </code>
      </pre>
    </div>
  );
}

function MessageBubble({ msg, onEntityClick }) {
  const isUser = msg.role === 'user';
  const entities = !isUser && msg.content ? extractEntities(msg.content) : [];

  return (
    <div
      className="animate-fade-in"
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        marginBottom: 12,
        padding: '0 16px',
      }}
    >
      {/* Avatar - AI only */}
      {!isUser && (
        <div style={{
          width: 28, height: 28, borderRadius: 8, flexShrink: 0, marginRight: 10, marginTop: 2,
          background: 'linear-gradient(135deg, #c4175e22, #0c0c1a)',
          border: '1px solid rgba(196,23,94,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontFamily: 'Geist Mono', color: '#c4175e',
        }}>
          DS
        </div>
      )}

      <div style={{ maxWidth: '72%', minWidth: 0 }}>
        <div style={{
          borderRadius: isUser ? '16px 16px 4px 16px' : '4px 16px 16px 16px',
          padding: isUser ? '10px 14px' : '14px 16px',
          background: isUser
            ? 'linear-gradient(135deg, rgba(196,23,94,0.2), rgba(122,13,56,0.3))'
            : 'rgba(255,255,255,0.03)',
          border: `1px solid ${isUser ? 'rgba(196,23,94,0.25)' : 'rgba(255,255,255,0.06)'}`,
          boxShadow: isUser ? '0 2px 12px rgba(196,23,94,0.12)' : '0 2px 8px rgba(0,0,0,0.3)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          wordBreak: 'break-word',
        }}>
          {isUser ? (
            <p style={{ margin: 0, fontSize: 14, color: '#eeeef6', lineHeight: 1.6 }}>{msg.content}</p>
          ) : msg.error ? (
            <p style={{ margin: 0, fontSize: 13, color: '#f87171', fontFamily: 'Geist Mono' }}>{msg.content}</p>
          ) : (
            <>
              <ReasoningBlock content={msg.reasoning} streaming={msg.streaming} />
              <div className={`prose-void ${msg.streaming ? 'stream-cursor' : ''}`}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  code: ({ node, inline, className, children, ...props }) =>
                    !inline
                      ? <CodeBlock className={className} {...props}>{children}</CodeBlock>
                      : <code className={className} {...props}>{children}</code>
                }}
              >
                {msg.content || ''}
              </ReactMarkdown>
            </div>
            </>
          )}
        </div>

        {/* Entity chips */}
        {entities.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8, paddingLeft: 2 }}>
            {entities.map((e, i) => (
              <button
                key={i}
                onClick={() => onEntityClick(e)}
                className={`tag-chip tag-${e.type === 'organization' ? 'org' : e.type}`}
                style={{ cursor: 'pointer', transition: 'opacity 0.15s' }}
                onMouseEnter={el => el.currentTarget.style.opacity = '0.7'}
                onMouseLeave={el => el.currentTarget.style.opacity = '1'}
              >
                {e.type === 'person' ? '◎' : e.type === 'product' ? '◆' : '⬡'} {e.text}
              </button>
            ))}
          </div>
        )}

        {/* Meta footer */}
        <div style={{
          marginTop: 4, paddingLeft: isUser ? 0 : 2,
          display: 'flex', alignItems: 'center', gap: 8,
          justifyContent: isUser ? 'flex-end' : 'flex-start',
        }}>
          <span style={{ fontSize: 10, color: '#2a2a42', fontFamily: 'Geist Mono' }}>
            {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </span>
          {msg.memoryRecall && (
            <span style={{ fontSize: 10, color: '#44445c', fontFamily: 'Geist Mono' }}>
              ⊕ {msg.memoryRecall.count} recalled
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessageList({ messages, loading, messagesEndRef }) {
  const [selectedEntity, setSelectedEntity] = useState(null);

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '20px 0' }}>

      {/* Empty state */}
      {messages.length === 0 && !loading && (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          height: '100%', gap: 16, padding: 40,
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: 14,
            background: 'linear-gradient(135deg, rgba(196,23,94,0.25), rgba(10,10,20,0.8))',
            border: '1px solid rgba(196,23,94,0.25)',
            boxShadow: '0 0 32px rgba(196,23,94,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, fontFamily: 'Geist Mono', color: '#c4175e',
          }}>
            DS
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#eeeef6', marginBottom: 6 }}>
              DeepSeek Void
            </div>
            <div style={{ fontSize: 13, color: '#44445c', maxWidth: 320, lineHeight: 1.6 }}>
              Forensic-grade reasoning. Zero hallucination. Full memory.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
            {['Explain quantum entanglement', 'Write a REST API in Go', 'Analyze this dataset', 'Debug my code'].map(p => (
              <div key={p} style={{
                fontSize: 12, padding: '6px 12px', borderRadius: 20,
                border: '1px solid rgba(255,255,255,0.07)',
                color: '#7878a0', cursor: 'default',
              }}>
                {p}
              </div>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg, idx) => (
        <MessageBubble key={idx} msg={msg} onEntityClick={setSelectedEntity} />
      ))}

      {/* Streaming loader */}
      {loading && (
        <div style={{ display: 'flex', padding: '0 16px', marginBottom: 12 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 8, flexShrink: 0, marginRight: 10, marginTop: 2,
            background: 'linear-gradient(135deg, #c4175e22, #0c0c1a)',
            border: '1px solid rgba(196,23,94,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontFamily: 'Geist Mono', color: '#c4175e',
          }}>DS</div>
          <div style={{
            padding: '14px 16px', borderRadius: '4px 16px 16px 16px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
            <span style={{ color: '#c4175e', fontFamily: 'Geist Mono', fontSize: 16, animation: 'cursorBlink 1.1s step-end infinite' }}>▌</span>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />

      {selectedEntity && (
        <SourcePanel highlight={selectedEntity} onClose={() => setSelectedEntity(null)} />
      )}
    </div>
  );
}
