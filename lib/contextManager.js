/**
 * CONTEXT MANAGER — delegates to Tracker.buildContext()
 * Kept for backward compatibility with existing API route imports.
 * New code should use Tracker directly.
 */

export { Tracker } from './tracker';

/**
 * Build context string from raw message array (legacy / fallback path).
 */
export function buildContext(history) {
  if (!history?.length) return 'No prior context.';
  const genesis = history.slice(0, 5);
  const recent  = history.slice(-40);
  const seen    = new Set();
  const merged  = [];
  const push = (msg) => {
    const key = `${msg.role}::${(msg.content || '').substring(0, 80)}`;
    if (!seen.has(key)) { seen.add(key); merged.push(msg); }
  };
  genesis.forEach(push);
  if (history.length > 5) merged.push({ role: 'system', content: `── [${history.length - 5} events compressed] ──` });
  recent.forEach(push);
  return merged.map(m => `[${(m.role || 'system').toUpperCase()}]: ${m.content}`).join('\n\n');
}

export function buildContextStats(history) {
  if (!history?.length) return { turns: 0, estimatedTokens: 0 };
  const totalChars = history.reduce((acc, m) => acc + (m.content?.length || 0), 0);
  return { turns: history.length, estimatedTokens: Math.ceil(totalChars / 4) };
}
