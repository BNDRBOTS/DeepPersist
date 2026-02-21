import { supabase } from './supabaseClient';
import { logger, LogEvent } from './logger';

const MAX_MESSAGES = 10000;

// ── SESSIONS ──────────────────────────────────────────

export async function getSession(userId) {
  try {
    const { data, error } = await supabase
      .from('sessions')
      .select('data')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    logger.debug(LogEvent.SESSION_RESTORE, { userId }, userId);
    return data?.data || null;
  } catch (e) {
    logger.error(LogEvent.CHAT_ERROR, { op: 'getSession', userId, error: e.message }, userId);
    return null;
  }
}

export async function saveSession(userId, sessionData) {
  try {
    const { error } = await supabase
      .from('sessions')
      .upsert({ user_id: userId, data: sessionData, updated_at: new Date().toISOString() });

    if (error) throw error;
    logger.debug(LogEvent.SESSION_INIT, { userId }, userId);
  } catch (e) {
    logger.error(LogEvent.CHAT_ERROR, { op: 'saveSession', userId, error: e.message }, userId);
  }
}

// ── MESSAGES ──────────────────────────────────────────

export async function addMessage(userId, message) {
  try {
    const { error } = await supabase
      .from('messages')
      .insert({
        user_id:   userId,
        role:      message.role,
        content:   message.content,
        metadata:  message.metadata || null,
        timestamp: message.timestamp || new Date().toISOString(),
      });

    if (error) throw error;

    // Prune to MAX_MESSAGES - run async, no await
    pruneMessages(userId).catch(() => {});

    logger.debug(LogEvent.MEMORY_WRITE, { userId, role: message.role, len: message.content?.length }, userId);
  } catch (e) {
    logger.error(LogEvent.CHAT_ERROR, { op: 'addMessage', userId, error: e.message }, userId);
  }
}

export async function getMessages(userId, limit = null) {
  try {
    let query = supabase
      .from('messages')
      .select('role, content, timestamp, metadata')
      .eq('user_id', userId)
      .order('timestamp', { ascending: true });

    if (limit) query = query.limit(limit);

    const { data, error } = await query;
    if (error) throw error;

    logger.debug(LogEvent.MEMORY_READ, { userId, count: data?.length }, userId);
    return data || [];
  } catch (e) {
    logger.error(LogEvent.CHAT_ERROR, { op: 'getMessages', userId, error: e.message }, userId);
    return [];
  }
}

export async function getMemoryState(userId) {
  try {
    const { count, error } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (error) throw error;
    return { count: count || 0, max: MAX_MESSAGES, pct: ((count || 0) / MAX_MESSAGES * 100).toFixed(1) };
  } catch (e) {
    return { error: e.message };
  }
}

async function pruneMessages(userId) {
  const { count } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (count > MAX_MESSAGES) {
    const excess = count - MAX_MESSAGES;
    const { data: old } = await supabase
      .from('messages')
      .select('id')
      .eq('user_id', userId)
      .order('timestamp', { ascending: true })
      .limit(excess);

    if (old?.length) {
      await supabase.from('messages').delete().in('id', old.map(m => m.id));
      logger.warn(LogEvent.MEMORY_TRIM, { userId, pruned: excess }, userId);
    }
  }
}

// ── LOGS ──────────────────────────────────────────────

export async function getLogs(userId, limit = 100) {
  try {
    const { data, error } = await supabase
      .from('logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (e) {
    return [];
  }
}
