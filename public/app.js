const NS = 'http://www.w3.org/2000/svg';
const state = { data: null, filter: 'all', loading: false };
let gradientSeq = 0;

const $ = (id) => document.getElementById(id);

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });

const isNum = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
const fmtUsd = (v) => (isNum(v) ? usd.format(Number(v)) : '—');
const fmtUsd0 = (v) => (isNum(v) ? usd0.format(Number(v)) : '—');
const fmtSigned = (v) => (isNum(v) ? `${Number(v) >= 0 ? '+' : '−'}${usd.format(Math.abs(Number(v)))}` : '—');
const fmtPct = (v, digits = 2) => (isNum(v) ? `${(Number(v) * 100).toFixed(digits)}%` : '—');
const fmtSignedPct = (v, digits = 2) => (isNum(v) ? `${Number(v) >= 0 ? '+' : '−'}${Math.abs(Number(v) * 100).toFixed(digits)}%` : '—');
const fmtQty = (v) => {
  if (!isNum(v)) return '—';
  const n = Number(v);
  return Number.isInteger(n) ? String(n) : n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
};
const fmtTime = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '—');
const fmtDateTime = (iso) => (iso
  ? new Date(iso).toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  : '—');
const toneOf = (v) => (!isNum(v) ? '' : Number(v) > 0 ? 'up' : Number(v) < 0 ? 'down' : '');
const ddText = (v) => (isNum(v) && Number(v) > 0.00005 ? `−${fmtPct(v)}` : '0.00%');

function h(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function empty(text) {
  return h('div', 'empty', text);
}

function svgEl(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function td(content, align = '') {
  const cell = h('td', align === 'right' ? 'right' : '');
  if (content instanceof Node) cell.append(content);
  else cell.textContent = content;
  return cell;
}

function showBanner(text, kind = 'warn') {
  const banner = $('banner');
  banner.textContent = text;
  banner.className = `banner${kind === 'error' ? ' error' : ''}`;
}

function hideBanner() {
  $('banner').className = 'banner hidden';
}

function renderChart(host, config) {
  host.replaceChildren();
  const points = Array.isArray(config.points) ? config.points : [];
  if (points.length < 2) {
    host.classList.remove('chart-wrap');
    host.append(empty(config.empty || 'Collecting history — needs at least two snapshots.'));
    return;
  }
  host.classList.add('chart-wrap');

  const W = 760;
  const H = config.height || 210;
  const top = 12;
  const bottom = H - 22;
  const values = points.map(config.value);

  let min = Math.min(...values);
  let max = Math.max(...values);
  if (config.zeroBase) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  if (max - min < 1e-9) {
    const nudge = Math.max(1, Math.abs(max) * 0.001);
    min -= nudge;
    max += nudge;
  }
  const pad = (max - min) * 0.1;
  min -= pad;
  max += pad;

  const x = (i) => (i / (points.length - 1)) * (W - 12) + 6;
  const y = (v) => bottom - ((v - min) / (max - min)) * (bottom - top);

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': config.label || 'chart' });

  const defs = svgEl('defs', {});
  const gid = `grad-${++gradientSeq}`;
  const grad = svgEl('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 });
  grad.append(
    svgEl('stop', { offset: '0%', 'stop-color': config.color, 'stop-opacity': 0.3 }),
    svgEl('stop', { offset: '100%', 'stop-color': config.color, 'stop-opacity': 0 }),
  );
  defs.append(grad);
  svg.append(defs);

  for (let i = 0; i <= 3; i += 1) {
    const value = min + ((max - min) * i) / 3;
    const yy = y(value);
    svg.append(svgEl('line', { x1: 0, x2: W, y1: yy, y2: yy, stroke: '#16202b', 'stroke-dasharray': i === 0 ? '' : '3 5' }));
    const label = svgEl('text', { x: 4, y: yy - 4, fill: '#43536a', 'font-size': 9.5, 'font-family': 'monospace' });
    label.textContent = config.axis(value);
    svg.append(label);
  }

  if (config.zeroBase) {
    svg.append(svgEl('line', { x1: 0, x2: W, y1: y(0), y2: y(0), stroke: '#2b3b4c' }));
  }

  const linePath = points
    .map((point, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(config.value(point)).toFixed(1)}`)
    .join(' ');
  const base = config.zeroBase ? y(0) : bottom;
  const areaPath = `${linePath} L${x(points.length - 1).toFixed(1)},${base.toFixed(1)} L${x(0).toFixed(1)},${base.toFixed(1)} Z`;

  svg.append(svgEl('path', { d: areaPath, fill: `url(#${gid})` }));
  svg.append(svgEl('path', {
    d: linePath,
    fill: 'none',
    stroke: config.color,
    'stroke-width': 1.6,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  }));

  const lastPoint = points[points.length - 1];
  svg.append(svgEl('circle', { cx: x(points.length - 1), cy: y(config.value(lastPoint)), r: 2.6, fill: config.color }));

  const firstLabel = svgEl('text', { x: 6, y: H - 6, fill: '#43536a', 'font-size': 9.5, 'font-family': 'monospace' });
  firstLabel.textContent = config.time(points[0]);
  const lastLabel = svgEl('text', { x: W - 6, y: H - 6, fill: '#43536a', 'font-size': 9.5, 'font-family': 'monospace', 'text-anchor': 'end' });
  lastLabel.textContent = config.time(lastPoint);
  svg.append(firstLabel, lastLabel);

  const crosshair = svgEl('line', { y1: top, y2: bottom, stroke: '#3d5065', 'stroke-dasharray': '3 4', opacity: 0 });
  const hoverDot = svgEl('circle', { r: 3.2, fill: '#0a0e13', stroke: config.color, 'stroke-width': 1.6, opacity: 0 });
  const overlay = svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent' });
  svg.append(crosshair, hoverDot, overlay);

  const tooltip = h('div', 'chart-tooltip');
  host.append(svg, tooltip);

  overlay.addEventListener('pointermove', (event) => {
    const rect = svg.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const index = Math.round(fraction * (points.length - 1));
    const point = points[index];
    const px = x(index);
    const py = y(config.value(point));
    crosshair.setAttribute('x1', px);
    crosshair.setAttribute('x2', px);
    crosshair.setAttribute('opacity', 0.9);
    hoverDot.setAttribute('cx', px);
    hoverDot.setAttribute('cy', py);
    hoverDot.setAttribute('opacity', 1);
    tooltip.textContent = config.tooltip(point);
    tooltip.style.left = `${Math.min(86, Math.max(14, (px / W) * 100))}%`;
    tooltip.classList.add('show');
  });

  overlay.addEventListener('pointerleave', () => {
    tooltip.classList.remove('show');
    crosshair.setAttribute('opacity', 0);
    hoverDot.setAttribute('opacity', 0);
  });
}

function renderKpis(data) {
  const host = $('kpis');
  const k = data.kpis;
  host.replaceChildren();
  const cards = [
    {
      label: 'Net asset',
      value: fmtUsd(k.netAsset),
      sub: `baseline ${fmtSigned(k.pnlSinceStart)} · ${fmtSignedPct(k.pnlSinceStartPct)}`,
      cls: toneOf(k.pnlSinceStart),
    },
    {
      label: 'Day P&L',
      value: fmtSigned(k.dayPnl),
      sub: `${fmtSignedPct(k.dayPnlPct)} · ${data.meta.reportTz.replace('_', ' ')}`,
      cls: toneOf(k.dayPnl),
    },
    {
      label: 'Unrealized P&L',
      value: k.unrealizedPnl == null ? '—' : fmtSigned(k.unrealizedPnl),
      sub: `${k.positionsCount} position${k.positionsCount === 1 ? '' : 's'}`,
      cls: toneOf(k.unrealizedPnl),
    },
    {
      label: 'Buying power',
      value: fmtUsd0(k.buyingPower),
      sub: `cash ${fmtUsd0(k.cash)}`,
      cls: '',
    },
    {
      label: 'Drawdown now',
      value: ddText(k.currentDrawdown),
      sub: 'peak to current equity',
      cls: k.currentDrawdown > 0.00005 ? 'down' : '',
    },
    {
      label: 'Max drawdown',
      value: ddText(k.maxDrawdown),
      sub: 'worst peak to trough',
      cls: k.maxDrawdown > 0.00005 ? 'down' : '',
    },
  ];
  for (const card of cards) {
    const node = h('div', 'kpi');
    node.append(
      h('div', 'kpi-label', card.label),
      h('div', `kpi-value ${card.cls}`.trim(), card.value),
      h('div', 'kpi-sub', card.sub),
    );
    host.append(node);
  }
}

function renderCharts(data) {
  const equity = data.equity || [];
  $('equity-meta').textContent = equity.length >= 2
    ? `${fmtDateTime(equity[0].ts)} → ${fmtDateTime(equity[equity.length - 1].ts)}`
    : 'collecting…';
  renderChart($('equity-chart'), {
    points: equity,
    height: 214,
    color: '#2fd6a5',
    axis: (v) => `$${compact.format(v)}`,
    time: (point) => fmtDateTime(point.ts),
    tooltip: (point) => `${fmtDateTime(point.ts)}  ·  ${fmtUsd(point.v)}`,
    value: (point) => point.v,
    label: 'Account equity over time',
    empty: 'Equity history needs at least two account snapshots. Let the server poll the moomoo CLI, or run `npm run collect` on a schedule.',
  });

  const k = data.kpis;
  $('dd-meta').textContent = `max ${fmtPct(k.maxDrawdown)} · now ${fmtPct(k.currentDrawdown)}`;
  renderChart($('dd-chart'), {
    points: data.drawdown || [],
    height: 214,
    color: '#ff6b6b',
    zeroBase: true,
    axis: (v) => `${(v * 100).toFixed(1)}%`,
    time: (point) => fmtDateTime(point.ts),
    tooltip: (point) => `${fmtDateTime(point.ts)}  ·  ${(point.dd * 100).toFixed(2)}%`,
    value: (point) => point.dd,
    label: 'Drawdown from peak equity',
    empty: 'Drawdown history needs at least two snapshots.',
  });
}

function positionPnl(position) {
  if (isNum(position.unrealizedPnl)) return Number(position.unrealizedPnl);
  if (isNum(position.price) && isNum(position.costPrice)) return (Number(position.price) - Number(position.costPrice)) * Number(position.qty);
  return null;
}

function renderPositions(data) {
  const host = $('positions');
  const positions = data.positions || [];
  const k = data.kpis;
  $('positions-meta').textContent = positions.length
    ? `${positions.length} open · exposure ${fmtPct(k.grossExposure)} · largest ${fmtPct(k.concentration)} (cap ${fmtPct(k.limitPct, 0)})`
    : '';
  host.replaceChildren();
  if (!positions.length) {
    host.append(empty('No open positions.'));
    return;
  }

  const table = h('table', 'table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const [label, align] of [
    ['Symbol', ''],
    ['Side', ''],
    ['Qty', 'right'],
    ['Cost', 'right'],
    ['Last', 'right'],
    ['Market value', 'right'],
    ['Unrealized', 'right'],
    ['Weight', ''],
  ]) {
    headRow.append(h('th', align, label));
  }
  thead.append(headRow);
  const tbody = document.createElement('tbody');

  for (const position of positions) {
    const pnl = positionPnl(position);
    const cost = Number(position.costPrice) * Number(position.qty);
    const pnlPct = isNum(position.pnlRatio) ? Number(position.pnlRatio) : pnl != null && cost > 0 ? pnl / cost : null;
    const weight = k.netAsset > 0 ? Math.abs(Number(position.marketValue) || 0) / k.netAsset : 0;

    const fill = h('div', `weight-fill${weight > k.limitPct ? ' over' : ''}`);
    fill.style.width = `${Math.min(100, (weight / Math.max(k.limitPct, 0.0001)) * 100).toFixed(1)}%`;
    const weightBar = h('div', 'weight');
    const track = h('div', 'weight-track');
    track.append(fill);
    weightBar.append(track, h('span', 'weight-label', fmtPct(weight, 1)));

    const symbol = h('span');
    symbol.append(h('span', 'symbol', position.symbol || '—'));
    if (position.name) symbol.append(h('span', 'name', position.name));

    const isShort = position.side === 'SELL' || position.side === 'SHORT';
    const pnlText = pnl == null ? '—' : `${fmtSigned(pnl)}${pnlPct != null ? ` · ${fmtSignedPct(pnlPct, 1)}` : ''}`;

    const row = document.createElement('tr');
    row.append(
      td(symbol),
      td(h('span', `badge ${isShort ? 'down' : 'up'}`, position.side || 'LONG')),
      td(h('span', 'num', fmtQty(position.qty)), 'right'),
      td(h('span', 'num', isNum(position.costPrice) ? fmtUsd(position.costPrice) : '—'), 'right'),
      td(h('span', 'num', isNum(position.price) ? fmtUsd(position.price) : '—'), 'right'),
      td(h('span', 'num', fmtUsd(position.marketValue)), 'right'),
      td(h('span', `num ${toneOf(pnl)}`.trim(), pnlText), 'right'),
      td(weightBar),
    );
    tbody.append(row);
  }

  table.append(thead, tbody);
  host.append(table);
}

function orderState(order) {
  if (Number(order.qty) > 0 && Number(order.filledQty) >= Number(order.qty)) return { label: 'filled', tone: 'up' };
  if (Number(order.filledQty) > 0) return { label: 'partial', tone: 'warn' };
  const raw = String(order.status ?? '').trim();
  return { label: raw ? `open ${raw}` : 'open', tone: 'accent' };
}

function renderOrders(data) {
  const host = $('orders');
  const orders = data.orders || [];
  $('orders-meta').textContent = orders.length ? `${orders.length} active` : '';
  host.replaceChildren();
  if (!orders.length) {
    host.append(empty('No open orders.'));
    return;
  }

  const table = h('table', 'table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const [label, align] of [
    ['Time', ''],
    ['Symbol', ''],
    ['Side', ''],
    ['Type', ''],
    ['Qty', 'right'],
    ['Filled', 'right'],
    ['Price', 'right'],
    ['Status', ''],
  ]) {
    headRow.append(h('th', align, label));
  }
  thead.append(headRow);
  const tbody = document.createElement('tbody');

  for (const order of orders) {
    const state = orderState(order);
    const row = document.createElement('tr');
    row.append(
      td(h('span', 'num muted', fmtDateTime(order.createTime))),
      td(h('span', 'symbol', order.symbol || '—')),
      td(h('span', `badge ${order.side === 'SELL' ? 'down' : 'up'}`, order.side || '—')),
      td(order.type || '—'),
      td(h('span', 'num', fmtQty(order.qty)), 'right'),
      td(h('span', 'num', fmtQty(order.filledQty)), 'right'),
      td(h('span', 'num', fmtUsd(order.price)), 'right'),
      td(h('span', `badge ${state.tone}`, state.label)),
    );
    tbody.append(row);
  }

  table.append(thead, tbody);
  host.append(table);
}

const cloudTone = (status) => {
  const raw = String(status || '').toLowerCase();
  if (/(run|active|progress)/.test(raw)) return 'up';
  if (/(fail|error|cancel)/.test(raw)) return 'down';
  if (/(done|complete|finish|archive)/.test(raw)) return 'muted';
  return 'accent';
};

function renderCloud(cloud) {
  const host = $('cloud');
  host.replaceChildren();
  if (!cloud) return;

  if (!cloud.configured) {
    host.append(empty('Add QODER_PAT to .env to stream Cloud Agents sessions here.'));
    const snippet = h('pre', 'snippet', 'QODER_PAT=your_personal_access_token\n# create one at qoder.com/cloud/pat-keys');
    host.append(snippet);
    return;
  }
  if (cloud.error) {
    host.append(empty(cloud.error));
    return;
  }
  if (!cloud.sessions.length) {
    host.append(empty('No sessions returned for this PAT.'));
    return;
  }

  const list = h('div', 'sessions');
  for (const session of cloud.sessions.slice(0, 8)) {
    const card = h('div', 'session');
    const top = h('div', 'session-top');
    top.append(
      h('div', 'session-title', session.title || 'Untitled session'),
      h('span', `badge ${cloudTone(session.status)}`, session.status || 'unknown'),
    );
    const meta = h('div', 'session-meta', [session.id, fmtDateTime(session.updatedAt)].filter(Boolean).join(' · '));
    card.append(top, meta);
    list.append(card);
  }
  host.append(list);
}

function decisionRow(decision) {
  const row = h('div', 'decision');

  const tone = decision.status === 'executed' ? 'up'
    : decision.status === 'rejected' ? 'down'
      : decision.status === 'approved' ? 'warn'
        : 'muted';
  const top = h('div', 'decision-top');
  top.append(
    h('div', 'decision-time', fmtDateTime(decision.ts)),
    h('span', `badge ${tone}`, decision.status),
  );
  row.append(top);

  const body = h('div', 'decision-body');
  const line = h('div', 'decision-line');
  const action = [decision.side, decision.symbol].filter(Boolean).join(' ') || decision.action || 'note';
  line.append(h('span', 'decision-action', action));
  if (isNum(decision.qty)) {
    line.append(h('span', 'decision-size', `${fmtQty(decision.qty)}${isNum(decision.price) ? ` @ ${fmtUsd(decision.price)}` : ''}`));
  }
  if (decision.sample) line.append(h('span', 'badge muted', 'sample'));
  for (const tag of (decision.tags || []).filter((tag) => tag !== 'sample')) {
    line.append(h('span', 'badge muted', tag));
  }
  body.append(line);

  if (decision.reason) body.append(h('div', 'decision-reason', decision.reason));
  const meta = [decision.agent, decision.run_id].filter(Boolean).join(' · ');
  if (meta) body.append(h('div', 'decision-meta', meta));

  const details = document.createElement('details');
  details.className = 'raw';
  const summary = document.createElement('summary');
  summary.textContent = 'raw json';
  const pre = h('pre', '', JSON.stringify(decision, null, 2));
  details.append(summary, pre);
  body.append(details);

  row.append(body);
  return row;
}

function renderDecisions(decisions) {
  const filters = $('decision-filters');
  filters.replaceChildren();

  const counts = { all: decisions.length };
  for (const decision of decisions) counts[decision.status] = (counts[decision.status] || 0) + 1;

  const order = ['all', 'executed', 'rejected', 'approved', 'proposed', 'skipped', 'cancelled'];
  for (const key of order) {
    if (key !== 'all' && !counts[key]) continue;
    const chip = h('button', `chip${state.filter === key ? ' active' : ''}`, `${key} ${counts[key] ?? 0}`);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      state.filter = key;
      renderDecisions(state.data?.decisions || []);
    });
    filters.append(chip);
  }

  const host = $('decisions');
  host.replaceChildren();
  const visible = state.filter === 'all' ? decisions : decisions.filter((decision) => decision.status === state.filter);
  if (!visible.length) {
    host.append(empty('No decisions logged yet. Append one with `npm run decision -- --action buy --symbol US.AAPL --status rejected --reason "spread too wide"`.'));
    return;
  }
  for (const decision of visible) host.append(decisionRow(decision));
}

function render() {
  const data = state.data;
  if (!data) return;

  $('account-label').textContent = [data.account.title, data.account.id, data.account.market].filter(Boolean).join(' · ') || 'paper account';
  const badge = $('source-badge');
  badge.textContent = data.source === 'cli' ? 'live · cli' : data.source === 'mcp' ? 'live · mcp' : data.source === 'snapshot' ? 'snapshot' : 'no data';
  badge.className = `pill ${data.source === 'cli' || data.source === 'mcp' ? 'live' : data.source === 'snapshot' ? 'snapshot' : 'none'}`;
  badge.title = `last fetch ${fmtDateTime(data.fetchedAt)}`;
  $('updated').textContent = `updated ${fmtTime(data.meta.generatedAt)}`;

  if (data.degraded && data.error) {
    const hint = data.error.includes('mcp-login')
      ? 'Run npm run mcp-login to read the account over MCP; until then the dashboard reads data/moomoo-snapshot.json.'
      : 'Install the moomoo CLI (github.com/MoomooOpen/moomoo-cli) and the server picks it up within a minute; until then the dashboard reads data/moomoo-snapshot.json.';
    showBanner(`${data.error}. ${hint}`, data.source === 'none' ? 'error' : 'warn');
  } else {
    hideBanner();
  }

  renderKpis(data);
  renderCharts(data);
  renderPositions(data);
  renderOrders(data);
  renderCloud(data.cloud);
  renderDecisions(data.decisions || []);

  $('foot').replaceChildren(
    h('span', '', 'moomoo paper account · simulated funds · not investment advice'),
    h('span', '', `poll ${Math.round(data.meta.pollMs / 1000)}s · snapshot ${Math.round(data.meta.snapshotEveryMs / 1000)}s · ${data.meta.reportTz}`),
  );
}

async function load(force = false) {
  if (state.loading) return;
  state.loading = true;
  $('refresh').disabled = true;
  try {
    const res = await fetch(`/api/dashboard${force ? '?refresh=1' : ''}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.data = await res.json();
    render();
  } catch (err) {
    showBanner(`Dashboard API unreachable: ${err.message}`, 'error');
  } finally {
    state.loading = false;
    $('refresh').disabled = false;
  }
}

$('refresh').addEventListener('click', () => load(true));
load();
setInterval(() => {
  if (!document.hidden) load();
}, 15000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) load();
});
