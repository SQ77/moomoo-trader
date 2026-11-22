import { appendDecision } from './store.mjs';

const STATUSES = new Set(['proposed', 'approved', 'rejected', 'executed', 'cancelled', 'skipped']);

const EVAL_TITLE = /^\s*eval\b/i;

export function isShadowAuditSession(session) {
  return session?.template?.id === 'tmpl_e5c7ff8fda4bb814c2f9aa2b'
    || /^\s*shadow[ -]audit\b/i.test(String(session?.title ?? ''))
    || Object.hasOwn(session?.metadata ?? {}, 'shadow_audit');
}

export function isEvalSession(session) {
  const metadata = session?.metadata;
  if (metadata && typeof metadata === 'object' && 'eval' in metadata) return true;
  return EVAL_TITLE.test(String(session?.title ?? ''));
}

const forwardBase = () => (process.env.QODER_FORWARD_BASE || 'https://api.qoder.com/api/v1/forward').replace(/\/+$/, '');
const pat = () => (process.env.QODER_PAT || '').trim();

export async function forwardGet(pathname) {
  const res = await fetch(`${forwardBase()}${pathname}`, {
    headers: { Authorization: `Bearer ${pat()}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${pathname}`);
  return res.json();
}

const getJson = (pathname) => forwardGet(pathname);

export async function listForwardSessions(limit = 12) {
  if (!pat()) return { configured: false, sessions: [], error: '' };
  try {
    const body = await getJson(`/sessions?limit=${encodeURIComponent(limit)}`);
    const sessions = (body?.data ?? []).slice(0, limit).map((session) => ({
      id: String(session.id ?? ''),
      title: String(session.title ?? 'Untitled run'),
      status: String(session.status ?? ''),
      template: String(session.template?.name ?? ''),
      credits: session.usage?.total_credits ?? null,
      createdAt: session.created_at ?? null,
      updatedAt: session.updated_at ?? null,
    }));
    return { configured: true, sessions, error: '' };
  } catch (err) {
    return { configured: true, sessions: [], error: String(err.message || err).slice(0, 200) };
  }
}

export function extractDecisions(text) {
  const found = [];
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = raw
      .trim()
      .replace(/^[-*]\s+/, '')
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/, '')
      .trim();
    if (!line.startsWith('{') || !line.endsWith('}')) continue;
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    if (!parsed || typeof parsed !== 'object') continue;
    if (parsed.mode === 'shadow' || parsed.kind === 'shadow_comparison' || parsed.order_authority === false) continue;
    if (!STATUSES.has(String(parsed.status ?? '').toLowerCase())) continue;
    if (!parsed.symbol && !parsed.side) continue;
    found.push(parsed);
  }
  return found;
}

export async function readSessionMessages(id) {
  const messages = [];
  let lastType = '';
  let lastEvent = null;
  let hasMore = true;
  let after = null;
  for (let page = 0; page < 20; page += 1) {
    const body = await getJson(`/sessions/${id}/events?limit=100${after ? `&after_id=${after}` : ''}`);
    for (const event of body?.data ?? []) {
      if (event?.type) {
        lastType = String(event.type);
        lastEvent = event;
      }
      if (event?.type !== 'agent.message') continue;
      const text = Array.isArray(event.content) ? event.content.map((part) => part?.text ?? '').join('\n') : '';
      if (text.trim()) messages.push(text.trim());
    }
    hasMore = Boolean(body?.has_more);
    if (!hasMore || !body?.last_id) break;
    after = body.last_id;
  }
  const complete = !hasMore
    && ['session.status_idle', 'session.status_completed'].includes(lastType)
    && lastEvent?.stop_reason?.type !== 'requires_action';
  return { messages, lastType, complete };
}

async function sessionMessages(id) {
  const { messages } = await readSessionMessages(id);
  return messages.join('\n');
}

export async function syncCloudDecisions({ sessions = 10 } = {}) {
  if (!pat()) return { configured: false, scanned: 0, appended: 0, duplicates: 0, error: '' };

  let list;
  try {
    list = await getJson(`/sessions?limit=${encodeURIComponent(sessions)}`);
  } catch (err) {
    return { configured: true, scanned: 0, appended: 0, duplicates: 0, error: String(err.message || err) };
  }

  let appended = 0;
  let duplicates = 0;
  let scanned = 0;
  let skippedEvals = 0;
  let skippedShadowAudits = 0;
  for (const session of list?.data ?? []) {
    if (isShadowAuditSession(session)) {
      skippedShadowAudits += 1;
      continue;
    }
    if (isEvalSession(session)) {
      skippedEvals += 1;
      continue;
    }
    let messages;
    try {
      messages = await sessionMessages(session.id);
    } catch {
      continue;
    }
    scanned += 1;
    for (const decision of extractDecisions(messages)) {
      const status = String(decision.status).toLowerCase();
      try {
        const saved = appendDecision(
          {
            ts: decision.ts,
            agent: decision.actor || 'cloud-agent',
            action: status,
            symbol: decision.symbol,
            side: decision.side,
            qty: decision.qty,
            price: decision.price,
            status,
            reason: decision.reason,
            risk: decision.risk,
            score: decision.score,
            run_id: session.id,
            tags: ['cloud', session.title].filter(Boolean),
          },
          { dedupe: true },
        );
        if (saved) appended += 1;
        else duplicates += 1;
      } catch {
        duplicates += 1;
      }
    }
  }
  return { configured: true, scanned, appended, duplicates, skippedEvals, skippedShadowAudits, error: '' };
}
