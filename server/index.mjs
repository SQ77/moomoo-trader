import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { loadEnv } from './env.mjs';

loadEnv();

const { publicDir } = await import('./paths.mjs');
const { fetchAccount } = await import('./moomoo.mjs');
const { appendEquity, buildMetrics, readDecisions } = await import('./store.mjs');
const { fetchCloudSessions } = await import('./cloud.mjs');
const { syncCloudDecisions } = await import('./cloudsync.mjs');

const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || '127.0.0.1';
const pollMs = Math.max(5000, Number(process.env.MOOMOO_POLL_MS || 30000));
const snapshotEveryMs = Math.max(10000, Number(process.env.SNAPSHOT_EVERY_MS || 60000));
const limitPct = Number(process.env.POSITION_LIMIT_PCT || 0.4);
const reportTz = process.env.REPORT_TZ || 'America/New_York';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
};

let cache = { at: 0, data: null };
let inflight = null;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function buildDashboard(force) {
  const account = await fetchAccount();
  if (account.source === 'cli' || account.source === 'mcp') appendEquity(account, snapshotEveryMs);
  const metrics = buildMetrics(account, { timeZone: reportTz, limitPct });
  const cloud = await fetchCloudSessions();
  return {
    account: {
      id: account.account?.id ?? '',
      market: account.account?.market ?? '',
      title: account.account?.title ?? '',
    },
    source: account.source,
    degraded: Boolean(account.degraded),
    error: account.error ?? '',
    fetchedAt: account.fetchedAt ?? new Date().toISOString(),
    funds: account.funds ?? null,
    positions: account.positions ?? [],
    orders: account.orders ?? [],
    decisions: readDecisions(300),
    cloud,
    ...metrics,
    meta: {
      pollMs,
      snapshotEveryMs,
      reportTz,
      limitPct,
      generatedAt: new Date().toISOString(),
    },
  };
}

async function dashboard(force) {
  if (!force && cache.data && Date.now() - cache.at < pollMs) return cache.data;
  if (inflight) return inflight;
  inflight = buildDashboard(force)
    .then((data) => {
      cache = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

async function serveStatic(res, pathname) {
  const relative = pathname === '/' ? '/index.html' : pathname;
  const target = normalize(join(publicDir(), relative));
  if (!target.startsWith(publicDir() + sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }
  try {
    const body = await readFile(target);
    res.writeHead(200, {
      'Content-Type': MIME[extname(target).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Content-Length': body.length,
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname === '/api/dashboard') {
      const data = await dashboard(url.searchParams.get('refresh') === '1');
      sendJson(res, 200, data);
      return;
    }
    if (url.pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        source: cache.data?.source ?? 'unknown',
        fetchedAt: cache.data?.fetchedAt ?? null,
        patConfigured: Boolean((process.env.QODER_PAT || '').trim()),
      });
      return;
    }
    if (url.pathname === '/api/sync') {
      const result = await syncCloudDecisions({ sessions: Number(url.searchParams.get('sessions')) || 10 });
      cache = { at: 0, data: null };
      sendJson(res, result.error ? 502 : 200, result);
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'unknown endpoint' });
      return;
    }
    await serveStatic(res, decodeURIComponent(url.pathname));
  } catch (err) {
    sendJson(res, 500, { error: String(err.message || err) });
  }
});

server.listen(port, host, () => {
  console.log(`moomoo agent dashboard → http://${host}:${port}`);
  console.log(`  account: ${process.env.MOOMOO_ACCOUNT_ID || 'auto (first US paper account)'} · market: ${process.env.MOOMOO_MARKET || 'US'}`);
  console.log(`  cloud PAT: ${(process.env.QODER_PAT || '').trim() ? 'configured (server-side only)' : 'not set'}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
