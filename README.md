# DeepSeek Void

> Forensic-grade AI chat interface. Deep glass void aesthetic. Streaming. Full memory. Deploy pipeline.

## Stack

- **Next.js 14** (Pages Router)
- **DeepSeek API** — streaming SSE
- **Supabase** — messages, sessions, forensic logs
- **Tailwind CSS** — void/magenta design tokens
- **react-markdown + rehype-highlight** — full markdown + syntax highlighting
- **GitHub API + Vercel API** — push-to-deploy pipeline

## Setup

```bash
npm install
cp .env.example .env.local
# Fill in all env vars
npm run dev
```

## Supabase

Run `supabase-schema.sql` in your Supabase SQL Editor to create:
- `sessions` — user preferences & state
- `messages`  — full conversation history (up to 10K/user)
- `logs`       — forensic event log (every request, deploy, error)

## Env Vars

See `.env.example` for all required variables.

## Features

| Feature | Description |
|---|---|
| **Streaming** | SSE streaming from DeepSeek — tokens appear in real-time |
| **5 Modes** | Chat · Learn · Research · Council · Code |
| **Code Canvas** | Split-panel JS editor with live execution |
| **Deploy Panel** | Push to GitHub + trigger Vercel production deploy |
| **Memory** | Full conversation history in Supabase, Genesis Lock context |
| **Entity Detection** | Auto-detects people/products/orgs with click-to-explore |
| **Forensic Logging** | Every event persisted to Supabase `logs` table |
| **Hotkeys** | `⌘K` focus · `⌘.` canvas · `⌘⇧S` sidebar · `⌘⇧D` deploy |

## Structure

```
pages/
  index.js          — Main chat UI
  _app.js           — Root layout + sidebar
  api/
    chat.js         — Streaming SSE handler
    deploy.js       — GitHub + Vercel deploy
    health.js       — System health check
    memory.js       — Memory state

components/
  Sidebar.js        — Glass sidebar navigation
  MessageList.js    — Markdown rendering + entity detection
  InputBar.js       — Controlled input + mode switching
  ModelSelector.js  — Model + temperature settings
  CodeCanvas.js     — Code editor + JS execution
  DeployPanel.js    — GitHub push + Vercel deploy UI
  SourcePanel.js    — Entity detail panel

lib/
  supabaseClient.js — Supabase singleton
  kvStore.js        — Messages + sessions CRUD
  logger.js         — Forensic structured logger
  contextManager.js — Genesis Lock + working memory
  reasoningPrompt.js — Mode-aware system prompts
```
