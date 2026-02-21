import { Tracker, extractSlotsFromTurn } from '../../lib/tracker';
import { buildSystemPrompt }             from '../../lib/reasoningPrompt';
import { getFlowPolicy, FlowName }       from '../../lib/stateMachine';
import { logger, LogEvent }              from '../../lib/logger';

export const config = { api: { responseLimit: false } };

const REASONER_MODEL = 'deepseek-reasoner';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { messages, userId = 'anonymous', mode = 'chat', structuredOutput = false } = req.body;
  if (!messages?.length) return res.status(400).json({ error: 'No messages provided' });

  const userMessage = messages[messages.length - 1];
  const requestId   = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  await logger.info(LogEvent.CHAT_REQUEST, { requestId, userId, mode }, userId);

  const tracker    = await Tracker.load(userId);
  await tracker.logUserMessage(userMessage.content, { requestId, mode });

  if (tracker.activeFlow !== mode) {
    if (tracker.activeFlow) await tracker.logFlowCompleted(tracker.activeFlow);
    await tracker.logFlowStarted(mode);
  }

  const trackerContext = tracker.buildContext();
  const flowPolicy     = getFlowPolicy(mode);
  const systemPrompt   = buildSystemPrompt(trackerContext, flowPolicy.instruction, tracker.slotSummary());

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const send = (data) => { res.write(`data: ${JSON.stringify(data)}\n\n`); res.flush?.(); };

  send({ type: 'start', requestId, stats: tracker.stats() });
  await logger.info(LogEvent.CHAT_STREAM_START, { requestId, userId, model: REASONER_MODEL }, userId);

  const controller = new AbortController();
  const timeout    = setTimeout(() => controller.abort(), 60000);

  let fullContent      = '';
  let reasoningContent = '';

  try {
    const upstream = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model:       REASONER_MODEL,
        stream:      true,
        temperature: flowPolicy.temperature,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.slice(-20).map(m => ({ role: m.role, content: m.content })),
        ],
        ...(structuredOutput && { response_format: { type: 'json_object' } }),
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    if (!upstream.ok) throw new Error(`DeepSeek ${upstream.status}: ${await upstream.text()}`);

    const reader  = upstream.body.getReader();
    const decoder = new TextDecoder();
    let   buffer  = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const raw = line.slice(6).trim();
        if (raw === '[DONE]') break;
        try {
          const delta = JSON.parse(raw).choices?.[0]?.delta;
          if (delta?.reasoning_content) { reasoningContent += delta.reasoning_content; send({ type: 'reasoning', content: delta.reasoning_content }); }
          if (delta?.content)           { fullContent      += delta.content;           send({ type: 'delta',     content: delta.content }); }
        } catch (_) {}
      }
    }

    send({ type: 'end', requestId });
    await logger.info(LogEvent.CHAT_STREAM_END, { requestId, userId, outputLen: fullContent.length, model: REASONER_MODEL }, userId);

  } catch (err) {
    clearTimeout(timeout);
    const isTimeout = err.name === 'AbortError';
    fullContent = isTimeout ? '[SYSTEM] Reasoning engine timed out. State preserved.' : `[SYSTEM] ${err.message}`;
    send({ type: 'error', content: fullContent });
    await tracker.logError(err.message, { requestId, isTimeout });
    await logger.error(LogEvent.CHAT_ERROR, { requestId, userId, error: err.message }, userId);
  }

  await tracker.logBotResponse(fullContent, { requestId, mode, model: REASONER_MODEL });

  const newSlots = extractSlotsFromTurn(userMessage.content, fullContent, tracker.slots);
  if (Object.keys(newSlots).length > 0) {
    await tracker.setSlots(newSlots);
    send({ type: 'slots', slots: newSlots });
  }

  res.end();
}
