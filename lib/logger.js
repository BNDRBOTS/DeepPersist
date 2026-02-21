import { supabase } from './supabaseClient';

/**
 * FORENSIC LOGGER
 * Every significant event is persisted to Supabase `logs` table.
 * Schema: id, user_id, event_type, payload (jsonb), level, created_at
 */

export const LogLevel = {
  DEBUG: 'debug',
  INFO:  'info',
  WARN:  'warn',
  ERROR: 'error',
  FATAL: 'fatal',
};

export const LogEvent = {
  // Chat
  CHAT_REQUEST:        'chat.request',
  CHAT_RESPONSE:       'chat.response',
  CHAT_ERROR:          'chat.error',
  CHAT_STREAM_START:   'chat.stream.start',
  CHAT_STREAM_END:     'chat.stream.end',
  CHAT_TIMEOUT:        'chat.timeout',
  // Memory
  MEMORY_READ:         'memory.read',
  MEMORY_WRITE:        'memory.write',
  MEMORY_TRIM:         'memory.trim',
  // Session
  SESSION_INIT:        'session.init',
  SESSION_RESTORE:     'session.restore',
  // Deploy
  DEPLOY_GITHUB_PUSH:  'deploy.github.push',
  DEPLOY_VERCEL_TRIGGER: 'deploy.vercel.trigger',
  DEPLOY_SUCCESS:      'deploy.success',
  DEPLOY_ERROR:        'deploy.error',
  // System
  HEALTH_CHECK:        'system.health',
  CONTEXT_BUILD:       'system.context.build',
};

export async function log(event, payload = {}, level = LogLevel.INFO, userId = 'system') {
  const entry = {
    user_id:    userId,
    event_type: event,
    level,
    payload: {
      ...payload,
      ts: new Date().toISOString(),
      env: process.env.NODE_ENV || 'development',
    },
    created_at: new Date().toISOString(),
  };

  // Always console log in dev
  if (process.env.NODE_ENV !== 'production') {
    const prefix = level === LogLevel.ERROR || level === LogLevel.FATAL ? '🔴' :
                   level === LogLevel.WARN  ? '🟡' : '🔵';
    console.log(`${prefix} [${event}]`, payload);
  }

  // Fire-and-forget to Supabase - never block the hot path
  supabase.from('logs').insert(entry).then(({ error }) => {
    if (error) console.error('[LOGGER] Supabase write failed:', error.message);
  });
}

// Convenience wrappers
export const logger = {
  debug: (event, payload, userId) => log(event, payload, LogLevel.DEBUG, userId),
  info:  (event, payload, userId) => log(event, payload, LogLevel.INFO,  userId),
  warn:  (event, payload, userId) => log(event, payload, LogLevel.WARN,  userId),
  error: (event, payload, userId) => log(event, payload, LogLevel.ERROR, userId),
  fatal: (event, payload, userId) => log(event, payload, LogLevel.FATAL, userId),
};
