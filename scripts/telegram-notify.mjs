import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const { forwardGet, readSessionMessages, extractDecisions, isEvalSession } = await import('../server/cloudsync.mjs');
const { dataDir, dataFile } = await import('../server/paths.mjs');
const { formatEt, escapeHtml } = await import('../server/telegram-format.mjs');

const TOKEN = () => (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const CHAT_ID = () => (process.env.TELEGRAM_CHAT_ID || '').trim();
const POLL_MS = Math.max(15000, Number(process.env.TELEGRAM_POLL_MS || 60000));
const MAX_ATTEMPTS = 5;

const args = process.argv.slice(2);
const has = (flag) => args.includes(`--${flag}`);
const param = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=').slice(1).join('=');

const stateFile = () => dataFile('telegram-state.json');

function readState() {
  try {
    const parsed = JSON.parse(readFileSync(stateFile(), 'utf8'));
    return {
      notified: parsed?.notified && typeof parsed.notified === 'object' ? parsed.notified : {},
      attempts: parsed?.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {},
    };
  } catch {
    return { notified: {}, attempts: {} };
  }
}

function writeState(state) {
  const pick = (source, keep) => Object.fromEntries(Object.keys(source).slice(-keep).map((id) => [id, source[id]]));
  mkdirSync(dataDir(), { recursive: true });
  writeFileSync(
    stateFile(),
    `${JSON.stringify({ notified: pick(state.notified, 50), attempts: pick(state.attempts, 60) }, null, 2)}\n`,
  );
}

const FINISHED = new Set(['idle', 'completed', 'failed', 'error']);
const COMPLETE_EVENT = new Set(['session.status_idle', 'session.thread_status_idle', 'session.status_completed']);

// Eval and maintenance sessions are not runs; they never belong in the channel.
const AUX_TITLE = /^\s*maintenance\b/i;
const isAux = (session) => isEvalSession(session) || AUX_TITLE.test(String(session?.title ?? ''));

// A run emits short progress notes between tool calls; only its decision lines matter here.
const money = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value ?? '');
  return number.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

function fills(decisions) {
  const seen = new Set();
  const lines = [];
  for (const decision of decisions) {
    if (String(decision.status || '').toLowerCase() !== 'executed') continue;
    const price = decision.price === null || decision.price === undefined ? '' : ` @ ${money(decision.price)}`;
    const line = `${String(decision.side || '').toUpperCase()} ${decision.qty ?? ''} ${decision.symbol || ''}${price}`
      .replace(/\s+/g, ' ')
      .trim();
    if (seen.has(line)) continue;
    seen.add(line);
    lines.push(line);
  }
  return lines;
}

function compose(session, messages) {
  const executed = fills(extractDecisions(messages.join('\n')));
  const head = `<b>${escapeHtml(formatEt(session.created_at))}</b> · ${escapeHtml(session.title || 'Cloud run')}`;
  const body = executed.length ? executed.map((line) => escapeHtml(line)) : ['no orders'];
  const chunks = [];
  let current = head;
  for (const line of body) {
    if (current.length + line.length + 1 > 3800) {
      chunks.push(current);
      current = line;
    } else {
      current = `${current}\n${line}`;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function sendTelegram(text, parseMode = 'HTML') {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN()}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: CHAT_ID(), text, parse_mode: parseMode, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.ok) {
    const detail = body?.description || 'send failed';
    // Fall back to plain text rather than drop the run when Telegram rejects the markup.
    if (String(detail).includes("can't parse entities") && parseMode) {
      return sendTelegram(text.replace(/<[^>]+>/g, ''), '');
    }
    throw new Error(`Telegram HTTP ${res.status}: ${detail}`);
  }
}

async function pollOnce({ dryRun = false, seed = false, markAll = false, only = '' } = {}) {
  const list = await forwardGet('/sessions?limit=20');
  const sessions = (list?.data ?? []).filter((session) => FINISHED.has(String(session.status)) && !isAux(session));
  const state = readState();
  const firstRun = !existsSync(stateFile());
  const targets = only ? sessions.filter((session) => session.id === only) : sessions;

  if (seed && firstRun && !only) {
    for (const session of targets) state.notified[session.id] = session.updated_at ?? '';
    writeState(state);
    return { scanned: sessions.length, sent: 0, seeded: targets.length, skipped: 0, deferred: 0 };
  }

  // Consume the backlog without sending: everything listed now is history, and
  // only runs that finish after this point should reach the channel.
  if (markAll && !only) {
    for (const session of targets) state.notified[session.id] = session.updated_at ?? '';
    writeState(state);
    return { scanned: sessions.length, sent: 0, seeded: 0, skipped: 0, deferred: 0, marked: targets.length };
  }

  let sent = 0;
  let skipped = 0;
  let deferred = 0;
  for (const session of targets) {
    if (!only && state.notified[session.id]) {
      skipped += 1;
      continue;
    }
    const { messages, lastType } = await readSessionMessages(session.id).catch(() => ({ messages: [], lastType: '' }));
    // A scheduled session is listed before it starts and its event stream lags the
    // status flip, so wait for the idle marker before treating a run as complete.
    if (!only && !COMPLETE_EVENT.has(lastType)) {
      deferred += 1;
      continue;
    }
    if (!messages.length) {
      const attempts = Number(state.attempts[session.id] || 0) + 1;
      state.attempts[session.id] = attempts;
      if (attempts >= MAX_ATTEMPTS) state.notified[session.id] = session.updated_at ?? '';
      writeState(state);
      skipped += 1;
      continue;
    }
    const parts = compose(session, messages);
    if (dryRun) {
      parts.forEach((part, index) => {
        console.log(`--- part ${index + 1}/${parts.length} (${part.length} chars) ---\n${part}`);
      });
    } else {
      for (const [index, part] of parts.entries()) {
        await sendTelegram(part);
        if (index < parts.length - 1) await new Promise((r) => setTimeout(r, 800));
      }
    }
    if (!dryRun) {
      state.notified[session.id] = session.updated_at ?? '';
      delete state.attempts[session.id];
      writeState(state);
    }
    sent += 1;
  }
  return { scanned: sessions.length, sent, seeded: 0, skipped, deferred };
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
    await sendTelegram(`<b>Telegram notifier OK</b>\n${new Date().toISOString()}`);
    console.log('test message sent');
    return;
  }
  if (has('skip-backlog')) {
    console.log(JSON.stringify(await pollOnce({ markAll: true })));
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
  if (has('serve')) {
    if (!requireCredentials()) return;
    const { createServer } = await import('node:http');
    // The platform kills the process when traffic stops, so this is a web service
    // that also polls: incoming requests keep it alive, and the seed on cold start
    // stops a fresh container from replaying sessions already reported.
    const status = { polled_at: null, last: null };
    let busy = false;
    const poll = async (seed) => {
      if (busy) return;
      busy = true;
      try {
        status.last = await pollOnce({ seed });
        status.polled_at = new Date().toISOString();
        if (status.last.sent) console.log(`${status.polled_at} sent ${status.last.sent} run report(s)`);
      } catch (err) {
        status.last = { error: err.message };
        console.error(`${new Date().toISOString()} poll failed: ${err.message}`);
      } finally {
        busy = false;
      }
    };
    const port = Number(process.env.PORT || 10000);
    // The uptime ping only needs a 200. A fixed small body with an explicit
    // Content-Length keeps cron services from aborting on chunked responses.
    const respond = (res, type, body) => {
      res.writeHead(200, {
        'content-type': type,
        'content-length': Buffer.byteLength(body),
        'cache-control': 'no-store',
        connection: 'close',
      });
      res.end(body);
    };
    createServer((req, res) => {
      if (req.url.split('?')[0] === '/status') {
        respond(res, 'application/json', JSON.stringify({ ok: true, at: new Date().toISOString(), poll: status }));
        return;
      }
      respond(res, 'text/plain', 'ok');
    }).listen(port, '0.0.0.0', () => {
      console.log(`serving on ${port}, polling every ${Math.round(POLL_MS / 1000)}s`);
    });
    await poll(true);
    setInterval(() => poll(false), POLL_MS);
    return;
  }
  if (!requireCredentials()) return;
  console.log(JSON.stringify(await pollOnce({ seed: true })));
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
