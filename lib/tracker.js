/**
 * TRACKER — RASA CALM PATTERN
 *
 * Every conversation is a sequence of typed, immutable events.
 * State is always derived by replaying events — never mutated directly.
 *
 * Event types (mirroring RASA's tracker model):
 *   user_message   — what the user said
 *   bot_response   — what the model replied
 *   slot_set       — a named memory variable was updated
 *   flow_started   — a mode/flow became active
 *   flow_completed — a mode/flow finished
 *   session_start  — a new conversation window opened (slots carry over)
 *   action_executed — a tool/action ran
 *   system_error   — a recoverable error was logged
 *
 * Slots = the assistant's cross-session memory.
 *   - Never expire (session_expiration_time: 0)
 *   - Carry over to new sessions (carry_over_slots: true)
 *   - Always injected into context before history
 *
 * Persistence: Supabase — append-only `events` table + `slots` table
 */

import { supabase } from './supabaseClient';
import { logger, LogEvent } from './logger';

// ── EVENT TYPES ───────────────────────────────────────────────────────────────

export const EventType = Object.freeze({
  USER_MESSAGE:   'user_message',
  BOT_RESPONSE:   'bot_response',
  SLOT_SET:       'slot_set',
  FLOW_STARTED:   'flow_started',
  FLOW_COMPLETED: 'flow_completed',
  SESSION_START:  'session_start',
  ACTION_EXECUTED:'action_executed',
  SYSTEM_ERROR:   'system_error',
});

// ── TRACKER CLASS ─────────────────────────────────────────────────────────────

export class Tracker {
  constructor(senderId) {
    this.senderId      = senderId;
    this.slots         = {};          // current resolved slot values
    this.events        = [];          // full event history (replayed on load)
    this.activeFlow    = null;        // currently running flow/mode
    this.latestEventTs = null;
  }

  // ── LOAD ──────────────────────────────────────────────────────────────────

  /**
   * Load full tracker state from Supabase.
   * Slots are loaded first (always current), then events.
   * If no tracker exists, a session_start event is inserted.
   */
  static async load(senderId) {
    const tracker = new Tracker(senderId);
    try {
      // 1. Load persisted slots (the "never forget" layer)
      const { data: slotRows } = await supabase
        .from('slots')
        .select('name, value, updated_at')
        .eq('sender_id', senderId);

      if (slotRows?.length) {
        for (const row of slotRows) {
          tracker.slots[row.name] = row.value;
        }
      }

      // 2. Load events
      const { data: eventRows } = await supabase
        .from('events')
        .select('*')
        .eq('sender_id', senderId)
        .order('timestamp', { ascending: true });

      if (eventRows?.length) {
        tracker.events       = eventRows;
        tracker.latestEventTs = eventRows[eventRows.length - 1].timestamp;

        // Resolve active flow from events
        for (const e of eventRows) {
          if (e.event_type === EventType.FLOW_STARTED)   tracker.activeFlow = e.data?.flow_name || null;
          if (e.event_type === EventType.FLOW_COMPLETED) tracker.activeFlow = null;
        }
      } else {
        // First time — emit session_start
        await tracker._appendEvent(EventType.SESSION_START, {
          config: { session_expiration_time: 0, carry_over_slots: true },
        });
      }

      logger.debug(LogEvent.MEMORY_READ, {
        senderId, slots: Object.keys(tracker.slots).length, events: tracker.events.length,
      }, senderId);
    } catch (e) {
      logger.error(LogEvent.CHAT_ERROR, { op: 'tracker.load', senderId, error: e.message }, senderId);
    }
    return tracker;
  }

  // ── SLOT OPERATIONS ───────────────────────────────────────────────────────

  getSlot(name) { return this.slots[name] ?? null; }

  /**
   * Set a slot value — persists immediately and emits a slot_set event.
   * This is the ONLY way to update memory. No direct mutation.
   */
  async setSlot(name, value) {
    this.slots[name] = value;

    // Persist slot
    const { error } = await supabase.from('slots').upsert({
      sender_id:  this.senderId,
      name,
      value,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'sender_id,name' });

    if (error) logger.error(LogEvent.CHAT_ERROR, { op: 'tracker.setSlot', name, error: error.message }, this.senderId);

    // Emit event
    await this._appendEvent(EventType.SLOT_SET, { name, value });
    logger.debug(LogEvent.MEMORY_WRITE, { senderId: this.senderId, slot: name }, this.senderId);
  }

  async setSlots(slotMap) {
    for (const [name, value] of Object.entries(slotMap)) {
      await this.setSlot(name, value);
    }
  }

  // ── MESSAGE OPERATIONS ────────────────────────────────────────────────────

  async logUserMessage(text, metadata = {}) {
    return this._appendEvent(EventType.USER_MESSAGE, { text, ...metadata });
  }

  async logBotResponse(text, metadata = {}) {
    return this._appendEvent(EventType.BOT_RESPONSE, { text, ...metadata });
  }

  async logFlowStarted(flowName) {
    this.activeFlow = flowName;
    return this._appendEvent(EventType.FLOW_STARTED, { flow_name: flowName });
  }

  async logFlowCompleted(flowName) {
    this.activeFlow = null;
    return this._appendEvent(EventType.FLOW_COMPLETED, { flow_name: flowName });
  }

  async logAction(actionName, metadata = {}) {
    return this._appendEvent(EventType.ACTION_EXECUTED, { action: actionName, ...metadata });
  }

  async logError(message, metadata = {}) {
    return this._appendEvent(EventType.SYSTEM_ERROR, { message, ...metadata });
  }

  // ── CONTEXT BUILDER ───────────────────────────────────────────────────────

  /**
   * Build the context string for LLM injection.
   * RASA pattern: slots (permanent memory) always first,
   * then genesis (original plan), then recent events.
   *
   * This ensures the model always knows the user even in new windows.
   */
  buildContext() {
    const parts = [];

    // 1. SLOTS — persistent memory, always injected regardless of history length
    const slotEntries = Object.entries(this.slots);
    if (slotEntries.length > 0) {
      parts.push('── PERSISTENT MEMORY (slots) ──');
      for (const [name, value] of slotEntries) {
        parts.push(`  ${name}: ${JSON.stringify(value)}`);
      }
    }

    if (this.events.length === 0) return parts.join('\n') || 'No prior context.';

    // 2. GENESIS — first 5 events (original intent, never dropped)
    const genesis = this.events.slice(0, 5);
    parts.push('\n── GENESIS (original session) ──');
    for (const e of genesis) {
      parts.push(this._formatEvent(e));
    }

    // 3. COMPRESSION MARKER (if history > 45 turns)
    if (this.events.length > 45) {
      parts.push(`\n── [${this.events.length - 45} events compressed] ──`);
    }

    // 4. RECENT — last 40 events (working memory)
    const recent = this.events.slice(-40);
    const recentUnique = genesis.length >= recent.length ? [] :
      recent.filter(e => !genesis.find(g => g.id === e.id));

    if (recentUnique.length > 0) {
      parts.push('\n── RECENT CONTEXT ──');
      for (const e of recentUnique) {
        parts.push(this._formatEvent(e));
      }
    }

    return parts.join('\n');
  }

  /**
   * Slot summary for system prompt header.
   * What the model knows about the user before any messages.
   */
  slotSummary() {
    const entries = Object.entries(this.slots);
    if (entries.length === 0) return null;
    return entries.map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ');
  }

  // ── STATS ─────────────────────────────────────────────────────────────────

  stats() {
    return {
      senderId:   this.senderId,
      eventCount: this.events.length,
      slotCount:  Object.keys(this.slots).length,
      activeFlow: this.activeFlow,
      latestTs:   this.latestEventTs,
    };
  }

  // ── PRIVATE ───────────────────────────────────────────────────────────────

  async _appendEvent(eventType, data = {}) {
    const ts = new Date().toISOString();
    const event = {
      sender_id:  this.senderId,
      event_type: eventType,
      data,
      timestamp:  ts,
    };

    const { data: inserted, error } = await supabase
      .from('events')
      .insert(event)
      .select('*')
      .single();

    if (error) {
      logger.error(LogEvent.CHAT_ERROR, { op: '_appendEvent', eventType, error: error.message }, this.senderId);
      return null;
    }

    this.events.push(inserted);
    this.latestEventTs = ts;
    return inserted;
  }

  _formatEvent(e) {
    switch (e.event_type) {
      case EventType.USER_MESSAGE:
        return `[USER]: ${e.data?.text || ''}`;
      case EventType.BOT_RESPONSE:
        return `[BOT]: ${e.data?.text || ''}`;
      case EventType.SLOT_SET:
        return `[MEMORY]: ${e.data?.name} = ${JSON.stringify(e.data?.value)}`;
      case EventType.FLOW_STARTED:
        return `[FLOW:START]: ${e.data?.flow_name}`;
      case EventType.FLOW_COMPLETED:
        return `[FLOW:END]: ${e.data?.flow_name}`;
      case EventType.ACTION_EXECUTED:
        return `[ACTION]: ${e.data?.action}`;
      case EventType.SESSION_START:
        return `[SESSION:START]`;
      case EventType.SYSTEM_ERROR:
        return `[ERROR]: ${e.data?.message}`;
      default:
        return `[${e.event_type.toUpperCase()}]: ${JSON.stringify(e.data)}`;
    }
  }
}

// ── SLOT EXTRACTOR ────────────────────────────────────────────────────────────
// Auto-extract memorable facts from conversation turns.
// Called after each bot response. Returns slot updates to persist.

export function extractSlotsFromTurn(userText, botText, existingSlots = {}) {
  const updates = {};

  // Name detection
  const nameMatch = userText.match(/(?:i[' ]?m|my name is|call me|i am)\s+([A-Z][a-z]{1,20})/i);
  if (nameMatch && !existingSlots.user_name) {
    updates.user_name = nameMatch[1];
  }

  // Preferred language/stack
  const langMatch = userText.match(/\b(python|javascript|typescript|go|rust|java|c\+\+|ruby|swift)\b/i);
  if (langMatch) updates.preferred_language = langMatch[1].toLowerCase();

  // Timezone hints
  const tzMatch = userText.match(/\b(EST|PST|CST|MST|UTC|GMT[+-]\d|[A-Z][a-z]+ time)\b/);
  if (tzMatch) updates.timezone_hint = tzMatch[1];

  return updates;
}
