import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dataDir, dataFile } from './paths.mjs';

const equityFile = () => dataFile('snapshots.jsonl');
const decisionsFile = () => dataFile('decisions.jsonl');

const DECISION_STATUSES = new Set(['proposed', 'approved', 'rejected', 'executed', 'cancelled', 'skipped']);

// Competition start NAV (2026-11-17 open); the account is scored from here, not from the first snapshot.
const START_NAV = 100000;

function readLines(file) {
  try {
    if (!existsSync(file)) return [];
    return readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => line.trim());
  } catch {
    return [];
  }
}

export function readEquity() {
  const points = [];
  for (const line of readLines(equityFile())) {
    try {
      const entry = JSON.parse(line);
      const ts = Date.parse(entry.ts);
      const equity = Number(entry.equity);
      if (!Number.isFinite(ts) || !Number.isFinite(equity) || equity <= 0) continue;
      points.push({ ts: new Date(ts).toISOString(), equity, cash: Number(entry.cash) || 0 });
    } catch {}
  }
  return points.sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
}

export function appendEquity(account, minIntervalMs) {
  const equity = account?.funds?.totalAsset;
  if (!['cli', 'mcp'].includes(account?.source) || !(equity > 0)) return false;
  const series = readEquity();
  const last = series.at(-1);
  const now = Date.now();
  if (last && now - Date.parse(last.ts) < minIntervalMs) return false;
  try {
    mkdirSync(dataDir(), { recursive: true });
    appendFileSync(
      equityFile(),
      `${JSON.stringify({
        ts: new Date(now).toISOString(),
        equity,
        cash: account.funds.cash,
        marketValue: account.funds.marketValue,
        unrealizedPnl: account.funds.unrealizedPnl,
        realizedPnl: account.funds.realizedPnl,
      })}\n`,
    );
    return true;
  } catch {
    return false;
  }
}

export function readDecisions(limit = 300) {
  const entries = [];
  for (const line of readLines(decisionsFile())) {
    try {
      const entry = JSON.parse(line);
      if (!entry || typeof entry !== 'object') continue;
      const ts = entry.ts ?? entry.timestamp ?? entry.time;
      const parsed = Date.parse(ts);
      if (!Number.isFinite(parsed)) continue;
      entries.push({
        ...entry,
        ts: new Date(parsed).toISOString(),
        status: String(entry.status ?? 'unknown').toLowerCase(),
      });
    } catch {}
  }
  return entries.sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts)).slice(0, limit);
}

export function appendDecision(input, { dedupe = false } = {}) {
  const entry = {
    ts: input.ts ? new Date(input.ts).toISOString() : new Date().toISOString(),
    agent: input.agent || 'agent',
    action: input.action || 'note',
    symbol: input.symbol || '',
    side: input.side ? String(input.side).toUpperCase() : '',
    qty: input.qty !== undefined && input.qty !== '' ? Number(input.qty) : undefined,
    price: input.price !== undefined && input.price !== '' ? Number(input.price) : undefined,
    status: String(input.status || 'proposed').toLowerCase(),
    reason: input.reason || '',
    risk: input.risk || '',
    score: input.score !== undefined && input.score !== null ? Number(input.score) : undefined,
    run_id: input.run_id || '',
    tags: Array.isArray(input.tags) ? input.tags : input.tags ? String(input.tags).split(',').map((tag) => tag.trim()).filter(Boolean) : [],
  };
  if (!DECISION_STATUSES.has(entry.status)) {
    throw new Error(`status must be one of: ${[...DECISION_STATUSES].join(', ')}`);
  }
  if (Number.isNaN(Date.parse(entry.ts))) throw new Error('invalid ts');
  if (dedupe) {
    const key = decisionKey(entry);
    if (readLines(decisionsFile()).some((line) => line.includes('"ts"') && decisionKeyFromLine(line) === key)) return null;
  }
  mkdirSync(dataDir(), { recursive: true });
  appendFileSync(decisionsFile(), `${JSON.stringify(entry)}\n`);
  return entry;
}

function decisionKey(entry) {
  const identity = `${entry.symbol}|${entry.side}|${entry.status}|${entry.qty ?? ''}|${entry.price ?? ''}`;
  return entry.run_id ? `${entry.run_id}|${identity}` : `${entry.ts}|${identity}`;
}

function decisionKeyFromLine(line) {
  try {
    const parsed = JSON.parse(line);
    const ts = Date.parse(parsed.ts);
    if (!Number.isFinite(ts)) return '';
    return decisionKey({ ts: new Date(ts).toISOString(), symbol: parsed.symbol || '', side: parsed.side || '', status: String(parsed.status || '').toLowerCase(), qty: parsed.qty, price: parsed.price, run_id: parsed.run_id || '' });
  } catch {
    return '';
  }
}

function dayKey(iso, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

function downsample(points, max) {
  if (points.length <= max) return points;
  const step = Math.ceil(points.length / max);
  const out = points.filter((_, index) => index % step === 0);
  if (out.at(-1) !== points.at(-1)) out.push(points.at(-1));
  return out;
}

export function buildMetrics(account, options = {}) {
  const tz = options.timeZone || process.env.REPORT_TZ || 'America/New_York';
  const limitPct = options.limitPct ?? Number(process.env.POSITION_LIMIT_PCT || 0.4);
  const series = readEquity();
  const funds = account.funds;
  const currentEquity = funds?.totalAsset > 0 ? funds.totalAsset : series.at(-1)?.equity ?? 0;

  const baseline = START_NAV;
  const todayKey = dayKey(new Date().toISOString(), tz);
  let dayBaseline = baseline;
  for (const point of series) {
    if (dayKey(point.ts, tz) !== todayKey) dayBaseline = point.equity;
  }

  let peak = baseline;
  let maxDrawdown = 0;
  const drawdown = series.map((point) => {
    peak = Math.max(peak, point.equity);
    const dd = peak > 0 ? (peak - point.equity) / peak : 0;
    maxDrawdown = Math.max(maxDrawdown, dd);
    return { ts: point.ts, dd: -dd };
  });
  if (currentEquity > 0) {
    peak = Math.max(peak, currentEquity);
    const dd = peak > 0 ? (peak - currentEquity) / peak : 0;
    maxDrawdown = Math.max(maxDrawdown, dd);
  }
  const currentDrawdown = peak > 0 ? (peak - currentEquity) / peak : 0;

  const positions = account.positions ?? [];
  const valueOf = (position) => Math.abs(position.marketValue || position.qty * (position.price || position.costPrice));
  const positionGross = positions.reduce((sum, position) => sum + valueOf(position), 0);
  const longValue = funds?.longValue ?? 0;
  const shortValue = funds?.shortValue ?? 0;
  const grossExposure = currentEquity > 0
    ? (longValue + shortValue > 0 ? (longValue + shortValue) / currentEquity : (funds?.marketValue || positionGross) / currentEquity)
    : 0;
  const concentration = currentEquity > 0 && positions.length
    ? Math.max(...positions.map(valueOf)) / currentEquity
    : 0;

  const dayPnl = currentEquity - dayBaseline;
  const sinceStart = currentEquity - baseline;

  return {
    equity: downsample(series, 720).map((point) => ({ ts: point.ts, v: point.equity })),
    drawdown: downsample(drawdown, 720),
    kpis: {
      netAsset: currentEquity,
      cash: funds?.cash ?? 0,
      buyingPower: funds?.buyingPower ?? 0,
      marketValue: funds?.marketValue ?? positionGross,
      unrealizedPnl: funds?.unrealizedPnl ?? null,
      realizedPnl: funds?.realizedPnl ?? null,
      dayPnl,
      dayPnlPct: dayBaseline > 0 ? dayPnl / dayBaseline : null,
      pnlSinceStart: sinceStart,
      pnlSinceStartPct: baseline > 0 ? sinceStart / baseline : null,
      currentDrawdown,
      maxDrawdown,
      grossExposure,
      concentration,
      limitPct,
      positionsCount: positions.length,
      openOrders: (account.orders ?? []).length,
      baseline,
      dayBaseline,
      equityPoints: series.length,
    },
    reportTz: tz,
  };
}
