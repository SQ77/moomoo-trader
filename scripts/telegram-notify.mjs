import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const { forwardGet } = await import('../server/cloudsync.mjs');
const { dataDir, dataFile } = await import('../server/paths.mjs');

const TOKEN = () => (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const CHAT_ID = () => (process.env.TELEGRAM_CHAT_ID || '').trim();
const POLL_MS = Math.max(15000, Number(process.env.TELEGRAM_POLL_MS || 60000));
const CHUNK = 3800;

const args = process.argv.slice(2);
const has = (flag) => args.includes(`--${flag}`);
const param = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=').slice(1).join('=');

const stateFile = () => dataFile('telegram-state.json');

function readState() {
  try {
    const parsed = JSON.parse(readFileSync(stateFile(), 'utf8'));
    return { notified: parsed?.notified && typeof parsed.notified === 'object' ? parsed.notified : {} };
  } catch {
    return { notified: {} };
  }
}

function writeState(state) {
  const ids = Object.keys(state.notified).slice(-50);
  const trimmed = { notified: Object.fromEntries(ids.map((id) => [id, state.notified[id]])) };
  mkdirSync(dataDir(), { recursive: true });
  writeFileSync(stateFile(), `${JSON.stringify(trimmed, null, 2)}\n`);
}

function render(session, body) {
  const credits = session.usage?.total_credits;
  const meta = [session.created_at, credits !== undefined ? `${credits} credits` : '', session.id].filter(Boolean).join(' · ');
  return `${session.title || 'Cloud run'}\n${meta}\n\n${body}`.trim();
}

function chunks(text) {
  const out = [];
  let rest = text;
  while (rest.length > CHUNK) {
    const cut = rest.lastIndexOf('\n', CHUNK);
    const end = cut > CHUNK * 0.5 ? cut : CHUNK;
    out.push(rest.slice(0, end));
    rest = rest.slice(end).replace(/^\n/, '');
  }
  if (rest) out.push(rest);
  return out;
}

async function sendTelegram(text) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN()}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: CHAT_ID(), text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.ok) throw new Error(`Telegram HTTP ${res.status}: ${body?.description || 'send failed'}`);
}

async function finalMessage(sessionId) {
  const events = await forwardGet(`/sessions/${sessionId}/events`);
  const messages = (events?.data ?? []).filter((event) => event?.type === 'agent.message');
  const last = messages.at(-1);
  if (!last) return '';
  return Array.isArray(last.content) ? last.content.map((part) => part?.text ?? '').join('\n').trim() : '';
}

const FINISHED = new Set(['idle', 'completed', 'failed', 'error']);

async function pollOnce({ dryRun = false, seed = false, only = '' } = {}) {
  const list = await forwardGet('/sessions?limit=20');
  const sessions = (list?.data ?? []).filter((session) => FINISHED.has(String(session.status)));
  const state = readState();
  const firstRun = !existsSync(stateFile());
  const targets = only ? sessions.filter((session) => session.id === only) : sessions;

  if (seed && firstRun && !only) {
    for (const session of targets) state.notified[session.id] = session.updated_at ?? '';
    writeState(state);
    return { scanned: sessions.length, sent: 0, seeded: targets.length, skipped: 0 };
  }

  let sent = 0;
  let skipped = 0;
  for (const session of targets) {
    if (!only && state.notified[session.id]) {
      skipped += 1;
      continue;
    }
    const body = await finalMessage(session.id).catch(() => '');
    if (!body) {
      state.notified[session.id] = session.updated_at ?? '';
      skipped += 1;
      continue;
    }
    const text = render(session, body);
    if (dryRun) {
      console.log(`--- would send (${text.length} chars) ---\n${text.slice(0, 2000)}${text.length > 2000 ? '\n…' : ''}`);
    } else {
      const parts = chunks(text);
      for (const [index, part] of parts.entries()) {
        await sendTelegram(part);
        if (index < parts.length - 1) await new Promise((r) => setTimeout(r, 800));
      }
    }
    if (!dryRun) {
      state.notified[session.id] = session.updated_at ?? '';
      writeState(state);
    }
    sent += 1;
  }
  return { scanned: sessions.length, sent, seeded: 0, skipped };
}

function requireCredentials() {
  if (TOKEN() && CHAT_ID()) return true;
  console.error('TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must be set in .env');
  console.error('  1. Open @BotFather in Telegram → /newbot → copy the token');
  console.error('  2. Send any message to your bot, then open https://api.telegram.org/bot<TOKEN>/getUpdates and copy result[0].message.chat.id');
  process.exitCode = 1;
  return false;
}

async function main() {
  if (has('test')) {
    if (!requireCredentials()) return;
    await sendTelegram(`Telegram notifier OK — ${new Date().toISOString()}`);
    console.log('test message sent');
    return;
  }
  if (has('dry-run')) {
    console.log(JSON.stringify(await pollOnce({ dryRun: true, only: param('session') || '' })));
    return;
  }
  if (has('session')) {
    if (!requireCredentials()) return;
    console.log(JSON.stringify(await pollOnce({ only: param('session') })));
    return;
  }
  if (has('watch')) {
    if (!requireCredentials()) return;
    const first = await pollOnce({ seed: true });
    console.log(`seeded ${first.seeded} existing session(s); watching every ${Math.round(POLL_MS / 1000)}s — Ctrl+C to stop`);
    setInterval(() => {
      pollOnce()
        .then((result) => {
          if (result.sent) console.log(`${new Date().toISOString()} sent ${result.sent} run report(s)`);
        })
        .catch((err) => console.error(`${new Date().toISOString()} poll failed: ${err.message}`));
    }, POLL_MS);
    return;
  }
  if (!requireCredentials()) return;
  console.log(JSON.stringify(await pollOnce({ seed: true })));
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
