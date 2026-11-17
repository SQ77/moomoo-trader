import { listForwardSessions } from './cloudsync.mjs';

export async function fetchCloudSessions(limit = 12) {
  const forward = await listForwardSessions(limit);
  if (forward.configured && forward.sessions.length) return forward;
  if (!forward.configured) return { configured: false, sessions: [], error: '' };
  if (forward.error && !forward.error.includes('404')) return forward;

  const pat = (process.env.QODER_PAT || '').trim();
  const base = (process.env.QODER_API_BASE || 'https://api.qoder.com/api/v1/cloud').replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/sessions?limit=${encodeURIComponent(limit)}`, {
      headers: { Authorization: `Bearer ${pat}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const message = body?.message || body?.error || '';
      return { configured: true, sessions: [], error: `Cloud API HTTP ${res.status}${message ? `: ${message}` : ''}` };
    }
    const raw = body?.sessions ?? body?.data?.sessions ?? body?.items ?? body?.data ?? (Array.isArray(body) ? body : []);
    const sessions = (Array.isArray(raw) ? raw : []).slice(0, limit).map((session) => ({
      id: String(session.id ?? session.session_id ?? session.sessionId ?? ''),
      title: String(session.title ?? session.name ?? session.summary ?? 'Untitled session'),
      status: String(session.status ?? session.state ?? ''),
      updatedAt: session.updated_at ?? session.updatedAt ?? session.last_active_at ?? null,
      createdAt: session.created_at ?? session.createdAt ?? null,
    }));
    return { configured: true, sessions, error: '' };
  } catch (err) {
    return { configured: true, sessions: [], error: String(err.message || err).slice(0, 200) };
  }
}
