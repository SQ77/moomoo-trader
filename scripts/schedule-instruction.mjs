import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const base = (process.env.QODER_FORWARD_BASE || 'https://api.qoder.com/api/v1/forward').replace(/\/+$/, '');
const pat = (process.env.QODER_PAT || '').trim();
if (!pat) throw new Error('QODER_PAT is not set in .env');

const root = resolve(import.meta.dirname, '..');
const scheduleId = process.env.SCHEDULE_ID || 'sched_10fd3187a42307de96755475';
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';

const args = process.argv.slice(2);
const mode = args[0];
const param = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=').slice(1).join('=');

async function call(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // leave null; the caller reports the raw body
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${method} ${path}: ${json ? JSON.stringify(json).slice(0, 600) : text.slice(0, 600)}`);
  return json;
}

const unwrap = (body) => body?.item ?? body?.data ?? body;

if (mode === 'read') {
  const schedule = unwrap(await call('GET', `/schedules/${scheduleId}`));
  const events = Array.isArray(schedule?.initial_events) ? schedule.initial_events : [];
  const first = events[0];
  const content = typeof first?.content === 'string'
    ? first.content
    : Array.isArray(first?.content)
      ? first.content.map((part) => part?.text ?? '').join('')
      : '';
  console.log(JSON.stringify({
    id: schedule?.id,
    name: schedule?.name,
    cron: schedule?.trigger_policy?.expression,
    timezone: schedule?.trigger_policy?.timezone ?? schedule?.timezone,
    stop_at: schedule?.stop_at,
    initial_events_version: schedule?.initial_events_version,
    updated_at: schedule?.updated_at,
    next_runs: schedule?.upcoming_runs_at,
    template_id: schedule?.template_id,
    execution: schedule?.execution_policy ?? schedule?.execution,
    identity_id: schedule?.identity_id,
    environment_id: schedule?.environment_id,
    vault_ids: schedule?.vault_ids,
    initial_events_shape: { count: events.length, type: first?.type, content_kind: typeof first?.content, chars: content.length },
    keys: Object.keys(schedule ?? {}),
    trigger_policy: schedule?.trigger_policy,
  }, null, 2));
  console.log(`\n--- first 300 chars of live instruction ---\n${content.slice(0, 300)}\n---`);

  const expect = param('expect');
  if (expect) {
    const want = readFileSync(resolve(root, expect), 'utf8');
    console.log(want.replace(/\n$/, '') === content
      ? `instruction matches ${expect} byte-for-byte (trailing newline trimmed by the API)`
      : `INSTRUCTION DIFFERS from ${expect} (live ${content.length} vs file ${want.length} chars)`);
  }

  const template = unwrap(await call('GET', `/templates/${templateId}`));
  const liveSystem = String(template?.system ?? '');
  const systemFile = param('system') || 'data/prompt/v16-system.txt';
  const fileSystem = readFileSync(resolve(root, systemFile), 'utf8');
  console.log(`\ntemplate ${templateId}: updated_at ${template?.updated_at}, system ${liveSystem.length} chars`);
  console.log(liveSystem === fileSystem
    ? `system matches ${systemFile} byte-for-byte`
    : `SYSTEM DIFFERS from ${systemFile} (live ${liveSystem.length} vs file ${fileSystem.length})`);
} else if (mode === 'apply') {
  const file = param('file');
  if (!file) throw new Error('usage: node scripts/schedule-instruction.mjs apply --file=<path>');
  const content = readFileSync(resolve(root, file), 'utf8');
  const body = await call('POST', `/schedules/${scheduleId}`, {
    initial_events: [{ type: 'user.message', content }],
  });
  const schedule = unwrap(body);
  console.log(JSON.stringify({
    id: schedule?.id,
    initial_events_version: schedule?.initial_events_version,
    updated_at: schedule?.updated_at,
    chars: content.length,
  }, null, 2));
} else {
  console.error('usage: node scripts/schedule-instruction.mjs read | apply --file=<path>');
  process.exit(1);
}
