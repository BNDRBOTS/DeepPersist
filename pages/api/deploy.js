import { logger, LogEvent } from '../../lib/logger';

/**
 * DEPLOY API
 * 1. Pushes a file to GitHub (creates/updates a file via Contents API)
 * 2. Triggers a Vercel deploy via their API
 *
 * Required ENV:
 *   GITHUB_TOKEN          - Personal access token with repo scope
 *   GITHUB_REPO           - owner/repo  (e.g. "acme/deepseek-chat")
 *   GITHUB_BRANCH         - Branch to push to (default: "main")
 *   VERCEL_TOKEN          - Vercel API token
 *   VERCEL_PROJECT_ID     - Project ID (prj_...)
 *   VERCEL_TEAM_ID        - Optional team ID (team_...)
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { action, file, content, commitMessage, userId = 'system' } = req.body;

  // ── GITHUB PUSH ───────────────────────────────────
  if (action === 'github-push') {
    try {
      const repo    = process.env.GITHUB_REPO;
      const branch  = process.env.GITHUB_BRANCH || 'main';
      const token   = process.env.GITHUB_TOKEN;

      if (!repo || !token) return res.status(500).json({ error: 'Missing GITHUB_REPO or GITHUB_TOKEN env vars' });

      // Get current SHA if file exists
      let sha;
      const existingRes = await fetch(
        `https://api.github.com/repos/${repo}/contents/${file}?ref=${branch}`,
        { headers: { Authorization: `token ${token}`, Accept: 'application/vnd.github+json' } }
      );
      if (existingRes.ok) {
        const existing = await existingRes.json();
        sha = existing.sha;
      }

      const pushRes = await fetch(
        `https://api.github.com/repos/${repo}/contents/${file}`,
        {
          method: 'PUT',
          headers: {
            Authorization:  `token ${token}`,
            Accept:         'application/vnd.github+json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: commitMessage || `chore: update ${file}`,
            content: Buffer.from(content).toString('base64'),
            branch,
            ...(sha && { sha }),
          }),
        }
      );

      if (!pushRes.ok) {
        const err = await pushRes.json();
        throw new Error(err.message || `GitHub ${pushRes.status}`);
      }

      const data = await pushRes.json();
      await logger.info(LogEvent.DEPLOY_GITHUB_PUSH, { file, sha: data.commit?.sha, userId }, userId);

      return res.status(200).json({
        success: true,
        commit:  data.commit?.sha,
        url:     data.content?.html_url,
      });
    } catch (e) {
      await logger.error(LogEvent.DEPLOY_ERROR, { action, error: e.message, userId }, userId);
      return res.status(500).json({ error: e.message });
    }
  }

  // ── VERCEL DEPLOY ──────────────────────────────────
  if (action === 'vercel-deploy') {
    try {
      const token     = process.env.VERCEL_TOKEN;
      const projectId = process.env.VERCEL_PROJECT_ID;
      const teamId    = process.env.VERCEL_TEAM_ID;

      if (!token || !projectId) return res.status(500).json({ error: 'Missing VERCEL_TOKEN or VERCEL_PROJECT_ID' });

      const teamParam = teamId ? `?teamId=${teamId}` : '';
      const deployRes = await fetch(`https://api.vercel.com/v13/deployments${teamParam}`, {
        method: 'POST',
        headers: {
          Authorization:  `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name:      projectId,
          target:    'production',
          gitSource: {
            type:   'github',
            repoId: process.env.GITHUB_REPO_ID,
            ref:    process.env.GITHUB_BRANCH || 'main',
          },
        }),
      });

      if (!deployRes.ok) {
        const err = await deployRes.json();
        throw new Error(err.error?.message || `Vercel ${deployRes.status}`);
      }

      const data = await deployRes.json();
      await logger.info(LogEvent.DEPLOY_VERCEL_TRIGGER, { deploymentId: data.id, url: data.url, userId }, userId);

      return res.status(200).json({
        success:      true,
        deploymentId: data.id,
        url:          `https://${data.url}`,
        readyState:   data.readyState,
      });
    } catch (e) {
      await logger.error(LogEvent.DEPLOY_ERROR, { action, error: e.message, userId }, userId);
      return res.status(500).json({ error: e.message });
    }
  }

  // ── DEPLOY STATUS ─────────────────────────────────
  if (action === 'vercel-status') {
    try {
      const { deploymentId } = req.body;
      const token = process.env.VERCEL_TOKEN;
      const teamParam = process.env.VERCEL_TEAM_ID ? `?teamId=${process.env.VERCEL_TEAM_ID}` : '';

      const statusRes = await fetch(
        `https://api.vercel.com/v13/deployments/${deploymentId}${teamParam}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await statusRes.json();
      return res.status(200).json({ readyState: data.readyState, url: data.url, id: data.id });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(400).json({ error: `Unknown action: ${action}` });
}
