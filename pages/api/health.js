import { getMemoryState } from '../../lib/kvStore';
import { logger, LogEvent } from '../../lib/logger';

export default async function handler(req, res) {
  const start  = Date.now();
  const checks = {};

  // Supabase ping
  try {
    const state = await getMemoryState('health-check');
    checks.supabase = { ok: !state.error, latency: Date.now() - start };
  } catch (e) {
    checks.supabase = { ok: false, error: e.message };
  }

  // DeepSeek key presence
  checks.deepseek_key = { ok: !!process.env.DEEPSEEK_API_KEY };
  checks.github_token = { ok: !!process.env.GITHUB_TOKEN };
  checks.vercel_token = { ok: !!process.env.VERCEL_TOKEN };

  const allOk = Object.values(checks).every(c => c.ok !== false);

  await logger.info(LogEvent.HEALTH_CHECK, { checks, allOk });

  res.status(allOk ? 200 : 503).json({
    status:   allOk ? 'ok' : 'degraded',
    checks,
    uptime:   process.uptime(),
    ts:       new Date().toISOString(),
  });
}
