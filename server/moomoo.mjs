import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { dataDir, dataFile } from './paths.mjs';
import { callTool, mcpAvailable } from './mcp.mjs';

const execFileAsync = promisify(execFile);
const snapshotFile = () => dataFile('moomoo-snapshot.json');

let binaryProbe;
let probeAt = 0;
let accountCache;
let lastCommandError = '';

function candidates() {
  const list = [];
  if (process.env.MOOMOO_BIN) list.push(process.env.MOOMOO_BIN);
  list.push('moomoo');
  if (process.platform === 'win32') list.push('moomoo.exe');
  list.push(join(homedir(), '.moomoo', 'bin', 'moomoo'));
  if (process.platform === 'win32') {
    list.push(join(homedir(), '.moomoo', 'bin', 'moomoo.exe'));
    if (process.env.LOCALAPPDATA) list.push(join(process.env.LOCALAPPDATA, 'MoomooCLI', 'bin', 'moomoo.exe'));
  }
  return list;
}

async function resolveBinary() {
  if (binaryProbe !== undefined && (binaryProbe !== null || Date.now() - probeAt < 60000)) return binaryProbe;
  for (const candidate of candidates()) {
    try {
      await execFileAsync(candidate, ['--version'], { timeout: 8000, windowsHide: true });
      binaryProbe = candidate;
      return binaryProbe;
    } catch (err) {
      if (err.code !== 'ENOENT') {
        binaryProbe = candidate;
        return binaryProbe;
      }
    }
  }
  binaryProbe = null;
  probeAt = Date.now();
  return binaryProbe;
}

function parseJson(text) {
  const raw = String(text).trim();
  try {
    return JSON.parse(raw);
  } catch {}
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) return JSON.parse(raw.slice(start, end + 1));
  throw new Error('moomoo CLI did not return JSON');
}

async function runJson(bin, args) {
  const { stdout } = await execFileAsync(bin, [...args, '--format', 'json'], {
    timeout: 30000,
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
  });
  return parseJson(stdout);
}

function unwrap(input) {
  let value = input;
  for (let depth = 0; depth < 3; depth += 1) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) break;
    if (value.data && typeof value.data === 'object') {
      value = value.data;
      continue;
    }
    if (value.cash_info || value.cashInfo) {
      value = value.cash_info ?? value.cashInfo;
      continue;
    }
    break;
  }
  return value ?? {};
}

function pick(source, ...keys) {
  if (!source || typeof source !== 'object') return undefined;
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) return source[key];
  }
  return undefined;
}

function num(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function numOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toIso(value) {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) {
    const ms = numeric > 1e14 ? numeric / 1000 : numeric > 1e11 ? numeric : numeric * 1000;
    const date = new Date(ms);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
}

function sideLabel(value) {
  const raw = String(value ?? '').trim().toUpperCase();
  if (raw === '1' || raw === 'BUY' || raw === 'LONG') return 'BUY';
  if (raw === '2' || raw === 'SELL' || raw === 'SHORT') return 'SELL';
  return raw || '—';
}

function typeLabel(value) {
  const raw = String(value ?? '').trim().toUpperCase();
  if (raw === '1' || raw === 'LIMIT') return 'LIMIT';
  if (raw === '3' || raw === 'MARKET') return 'MARKET';
  return raw || '—';
}

function positionSide(value) {
  const raw = String(value ?? '').trim().toUpperCase();
  if (raw === '1' || raw === 'LONG' || raw === 'BUY') return 'LONG';
  if (raw === '2' || raw === 'SHORT' || raw === 'SELL') return 'SHORT';
  return raw || 'LONG';
}

export function normalizeFunds(raw) {
  const root = unwrap(raw);
  const funds = root.cash_info ?? root.cashInfo ?? root;
  return {
    totalAsset: numOrNull(pick(funds, 'total_asset', 'totalAsset')) ?? 0,
    cash: num(pick(funds, 'balance', 'cash', 'cash_balance', 'cashBalance')),
    buyingPower: num(pick(funds, 'max_power_long', 'maxPowerLong', 'max_power', 'buyingPower')),
    marketValue: num(pick(funds, 'mv', 'market_value', 'marketValue')),
    longValue: num(pick(funds, 'long_mv', 'longMv', 'long_value', 'longValue')),
    shortValue: num(pick(funds, 'short_mv', 'shortMv', 'short_value', 'shortValue')),
    unrealizedPnl: numOrNull(pick(funds, 'unrealized_profit', 'unrealizedProfit')),
    realizedPnl: numOrNull(pick(funds, 'realized_profit', 'realizedProfit')),
  };
}

export function normalizePositions(raw) {
  const root = unwrap(raw);
  const list = root.positions ?? root.position_list ?? root.list ?? (Array.isArray(root) ? root : []);
  return list.map((item) => {
    const side = positionSide(pick(item, 'side', 'direction'));
    const qty = num(pick(item, 'qty', 'quantity', 'volume'));
    const costPrice = num(pick(item, 'cost_price', 'costPrice', 'avg_cost', 'avgCost'));
    const price = num(pick(item, 'nominal_price', 'nominalPrice', 'last_price', 'price', 'cur_price', 'curPrice', 'market_price'));
    let marketValue = num(pick(item, 'market_val', 'marketVal', 'market_value', 'marketValue', 'mv'));
    if (!marketValue && qty > 0 && price > 0) marketValue = qty * price;
    let unrealizedPnl = numOrNull(pick(item, 'pl_val', 'plVal', 'unrealized_profit', 'unrealizedProfit', 'profit'));
    if (unrealizedPnl === null && qty > 0 && price > 0 && costPrice > 0) {
      unrealizedPnl = side === 'SHORT' ? (costPrice - price) * qty : (price - costPrice) * qty;
    }
    return {
      symbol: String(pick(item, 'symbol', 'code') ?? ''),
      name: String(pick(item, 'stock_name', 'stockName', 'name') ?? ''),
      side,
      qty,
      costPrice,
      price,
      marketValue,
      unrealizedPnl,
      pnlRatio: numOrNull(pick(item, 'pl_ratio', 'plRatio', 'pnl_ratio', 'pnlRatio', 'profit_ratio')),
    };
  });
}

export function normalizeOrders(raw) {
  const root = unwrap(raw);
  const list = root.orders ?? root.order_list ?? root.list ?? (Array.isArray(root) ? root : []);
  return list.map((item) => ({
    id: String(pick(item, 'order_id', 'orderId', 'id') ?? ''),
    symbol: String(pick(item, 'symbol', 'code') ?? ''),
    name: String(pick(item, 'stock_name', 'stockName', 'name') ?? ''),
    side: sideLabel(pick(item, 'side', 'trd_side', 'order_side')),
    type: typeLabel(pick(item, 'order_type', 'orderType')),
    qty: num(pick(item, 'qty', 'quantity', 'volume')),
    filledQty: num(pick(item, 'cum_qty', 'cumQty', 'filled_qty', 'dealt_qty')),
    price: num(pick(item, 'price', 'order_price')),
    avgFillPrice: num(pick(item, 'avg_fill_price', 'avgFillPrice', 'dealt_avg_price')),
    status: pick(item, 'status', 'order_status', 'orderStatus') ?? null,
    createTime: toIso(pick(item, 'create_time', 'createTime', 'order_time', 'orderTime')),
    text: String(pick(item, 'text', 'remark', 'note') ?? ''),
  }));
}

async function resolveAccount(bin) {
  const market = (process.env.MOOMOO_MARKET || 'US').trim().toUpperCase();
  const explicit = (process.env.MOOMOO_ACCOUNT_ID || '').trim();
  if (explicit) return { id: explicit, market, title: '' };
  if (accountCache) return accountCache;

  const raw = await runJson(bin, ['sim', 'account', 'list']);
  const accounts = unwrap(raw).accounts ?? [];
  const chosen = accounts.find((item) => Number(pick(item, 'market_id', 'marketId')) === 100) ?? accounts[0];
  if (!chosen) throw new Error('no paper trading account found');
  accountCache = {
    id: String(pick(chosen, 'account_id', 'accountId')),
    market,
    title: String(pick(chosen, 'account_title', 'accountTitle') ?? ''),
  };
  return accountCache;
}

// The dashboard refetches on every page load; only a changed book rewrites the
// file, so an untouched account does not churn the working tree.
function writeSnapshot(data) {
  try {
    const stamp = (value) => JSON.stringify({ ...value, fetchedAt: '', savedAt: '' });
    const previous = readSnapshot();
    if (previous && stamp(previous) === stamp(data)) return;
    mkdirSync(dataDir(), { recursive: true });
    writeFileSync(snapshotFile(), `${JSON.stringify({ ...data, savedAt: new Date().toISOString() }, null, 2)}\n`);
  } catch {}
}

export function readSnapshot() {
  try {
    if (!existsSync(snapshotFile())) return null;
    return JSON.parse(readFileSync(snapshotFile(), 'utf8'));
  } catch {
    return null;
  }
}

function explain(err) {
  const detail = String(err.stderr || err.message || err).trim().split(/\r?\n/)[0];
  return detail.slice(0, 300);
}

function withMarket(symbol, market) {
  const raw = String(symbol ?? '').trim();
  if (!raw) return raw;
  return raw.includes('.') ? raw : `${market}.${raw}`;
}

async function fetchViaMcp(market) {
  const explicit = (process.env.MOOMOO_ACCOUNT_ID || '').trim();
  const list = await callTool('sim_trade_account_list', {});
  const accounts = unwrap(list).accounts ?? [];
  const chosen =
    accounts.find((item) => explicit && String(pick(item, 'account_id', 'accountId')) === explicit) ??
    accounts.find((item) => Number(pick(item, 'market_id', 'marketId')) === 100);
  if (!chosen) throw new Error(explicit ? `account ${explicit} not found` : 'no US paper trading account found');

  const id = String(pick(chosen, 'account_id', 'accountId'));
  const marketId = Number(pick(chosen, 'market_id', 'marketId') ?? 100);
  accountCache = { id, market, title: String(pick(chosen, 'account_title', 'accountTitle') ?? '') };

  const [fundsRaw, positionsRaw, ordersRaw] = await Promise.all([
    callTool('sim_trade_cash_info', { acc_id: id }),
    callTool('sim_trade_position_list', { acc_id: id, market: marketId }),
    callTool('sim_trade_history_order_list', { acc_id: id, market: marketId, page_size: 100 }),
  ]);

  const positions = normalizePositions(positionsRaw)
    .filter((position) => position.qty > 0)
    .map((position) => ({
      ...position,
      symbol: withMarket(position.symbol, market),
      // sim_trade_position_list reports profit_ratio in percent; the UI expects a fraction.
      pnlRatio: position.pnlRatio == null ? null : position.pnlRatio / 100,
    }));

  const funds = normalizeFunds(fundsRaw);
  if (funds.unrealizedPnl == null && positions.length) {
    funds.unrealizedPnl = positions.reduce((sum, position) => sum + (Number(position.unrealizedPnl) || 0), 0);
  }

  return {
    source: 'mcp',
    fetchedAt: new Date().toISOString(),
    account: {
      id,
      market,
      title: accountCache.title || `${market} paper account`,
    },
    funds,
    positions,
    orders: normalizeOrders(ordersRaw)
      .filter((order) => String(order.status) === '2')
      .map((order) => ({ ...order, symbol: withMarket(order.symbol, market) })),
  };
}

export async function fetchAccount() {
  const market = (process.env.MOOMOO_MARKET || 'US').trim().toUpperCase();
  const problems = [];
  lastCommandError = '';

  if (mcpAvailable()) {
    try {
      const data = await fetchViaMcp(market);
      writeSnapshot(data);
      return data;
    } catch (err) {
      problems.push(`moomoo MCP: ${explain(err)}`);
    }
  } else if (String(process.env.MOOMOO_MCP || '').toLowerCase() !== 'off') {
    problems.push('moomoo MCP not logged in — run npm run mcp-login');
  }

  const bin = await resolveBinary();
  if (bin) {
    try {
      const account = await resolveAccount(bin);
      const fundsRaw = await runJson(bin, ['sim', 'account', 'funds', '--account', account.id]);
      const positionsRaw = await runJson(bin, ['sim', 'position', '--account', account.id, '--market', account.market]);
      const ordersRaw = await runJson(bin, ['sim', 'order', 'list', '--account', account.id, '--market', account.market]);
      const data = {
        source: 'cli',
        fetchedAt: new Date().toISOString(),
        account: {
          id: account.id,
          market: account.market,
          title: account.title || `${account.market} paper account`,
        },
        funds: normalizeFunds(fundsRaw),
        positions: normalizePositions(positionsRaw),
        orders: normalizeOrders(ordersRaw),
      };
      writeSnapshot(data);
      return data;
    } catch (err) {
      problems.push(`moomoo CLI: ${explain(err)}`);
    }
  } else {
    problems.push('moomoo CLI not found');
  }

  lastCommandError = problems.join(' · ');

  const snapshot = readSnapshot();
  if (snapshot) {
    return {
      ...snapshot,
      source: 'snapshot',
      degraded: true,
      error: `${lastCommandError} — showing last saved snapshot`,
    };
  }

  return {
    source: 'none',
    degraded: true,
    error: lastCommandError || 'no data source available',
    fetchedAt: new Date().toISOString(),
    account: { id: '', market, title: 'No data source' },
    funds: null,
    positions: [],
    orders: [],
  };
}
