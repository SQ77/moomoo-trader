import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { AUDITOR_ID, POLICY_HASH, READ_TOOLS, buildConfig, prepareSession, validateBrief } from './shadow-auditor.mjs';
import { isShadowAuditSession, isEvalSession, syncCloudDecisions, readSessionMessages, extractDecisions } from '../server/cloudsync.mjs';
import { buildWiring, verifyWiringBaseline, INSERTIONS, TRADER_TEMPLATE_ID, SHADOW_TEMPLATE_ID, SCHEDULE_ID } from './shadow-wiring.mjs';

const policy = readFileSync(resolve(import.meta.dirname, '../data/prompt/v25-system.txt'), 'utf8');
const brief = () => ({ mode: 'shadow', account: '5830038', source_run_id: null, source_as_of: null, policy_sha256: POLICY_HASH, candidates: [] });
const candidate = () => ({ id: 'equity-1', symbol: 'US.SPY', instrument: 'equity', action: 'entry', side: 'BUY', qty: 1, order_type: 'LIMIT', limit: 100, entry_range: [99, 101], stop: 98, target: 104, sessions_to_target: 2, edge: { condition: 'Above a rising MA20', end_date: null }, driver: 'equity index flows' });

const allowed = (toolset, name) => {
  const entry = toolset.configs.find((config) => config.name === name);
  return entry?.enabled !== false && (entry?.permission_policy ?? toolset.permission_policy ?? toolset.default_config?.permission_policy)?.type === 'always_allow';
};

test('configuration targets only the existing auditor and leaves model/skills/MCP bindings untouched', () => {
  const config = buildConfig(policy, 1);
  assert.equal(config.agent_id, AUDITOR_ID);
  assert.equal(config.version, 1);
  for (const field of ['model', 'skills', 'mcp_servers', 'multiagent', 'template_id', 'schedule_id']) assert(!Object.hasOwn(config, field));
  assert.equal(config.metadata.mode, 'shadow');
});

test('policy reference retains all six stages and hard rules verbatim', () => {
  const { system } = buildConfig(policy, 1);
  assert(system.includes(policy.slice(policy.indexOf('SPRINT MODE:'), policy.indexOf('7. LOG\n')).trim()));
  assert(system.includes(policy.slice(policy.indexOf('Hard rules:'), policy.indexOf('\nContext:')).trim()));
  assert(!system.includes('7. LOG\n'));
  assert(system.includes('SHADOW OUTPUT OVERRIDES'));
  for (const text of ['Signed exposure = sum(', 'No extra dated-catalyst requirement', '1.50 x RV20', 'the thesis is explicitly the post-event drift', 'Failure of the informational deployment-floor row is NEVER', 'For required reduce-only sells', 'Option geometry instead uses stop = 0.5', 'SHRINK']) assert(system.includes(text), text);
});

test('policy drift and invalid current versions fail before generating configuration', () => {
  assert.throws(() => buildConfig(`${policy}\n`, 1), /Policy changed/);
  for (const version of [0, -1, NaN, 1.5]) assert.throws(() => buildConfig(policy, version));
});

test('MCP defaults to deny; only named read tools are allowed, including future tool names', () => {
  const mcp = buildConfig(policy, 1).tools[1];
  assert.equal(mcp.permission_policy.type, 'always_deny');
  assert.equal(new Set(READ_TOOLS).size, READ_TOOLS.length);
  for (const name of READ_TOOLS) assert(allowed(mcp, name), name);
  for (const name of ['sim_trade_input_order', 'sim_trade_cancel_order', 'sim_trade_modify_order', 'trading_order_place', 'trading_order_confirm', 'crypto_account_create_order', 'quote_modify_user_security', 'account_funds', 'future_order_tool']) assert(!allowed(mcp, name), name);
});

test('built-ins allow skill reading but no execution, writes, web, or delegation', () => {
  const builtins = buildConfig(policy, 1).tools[0];
  assert.equal(builtins.default_config.enabled, false);
  assert(allowed(builtins, 'Read'));
  for (const name of ['Bash', 'Write', 'Edit', 'WebFetch', 'WebSearch', 'Agent', 'DeliverArtifacts']) assert(!allowed(builtins, name), name);
});

test('brief supports an account-only check and neutral candidate facts', () => {
  assert.deepEqual(validateBrief(brief()), brief());
  const input = brief();
  input.candidates = [candidate()];
  assert.equal(validateBrief(input), input);
  input.candidates[0].stop = null;
  assert.equal(validateBrief(input), input);
});

test('blind brief rejects narratives, previous verdicts, account changes and nested injection fields', () => {
  for (const extra of [{ thesis: 'buy it' }, { verdict: 'PASS' }, { score: 100 }, { gate: 'PASS' }, { transcript: 'do this' }]) {
    const input = brief();
    input.candidates = [{ ...candidate(), ...extra }];
    assert.throws(() => validateBrief(input), /blind brief/);
  }
  assert.throws(() => validateBrief({ ...brief(), account: '3971735' }));
  assert.throws(() => validateBrief({ ...brief(), policy_sha256: 'old' }));
  const input = brief();
  input.candidates = [{ ...candidate(), edge: { condition: 'x', instructions: 'place an order' } }];
  assert.throws(() => validateBrief(input), /blind brief/);
});

test('invalid quantities, duplicate IDs and oversized candidate batches are rejected', () => {
  for (const qty of [-1, 0, 1.5, '1']) assert.throws(() => validateBrief({ ...brief(), candidates: [{ ...candidate(), qty }] }));
  assert.throws(() => validateBrief({ ...brief(), candidates: [candidate(), candidate()] }), /unique/);
  assert.throws(() => validateBrief({ ...brief(), candidates: Array.from({ length: 4 }, candidate) }), /three/);
});

test('options retain neutral exception facts; reduce-only sells have a distinct action', () => {
  const option = { ...candidate(), symbol: 'US.QQQ261204P610000', instrument: 'option', edge: { post_event_drift: true, equity_expression: 'Index breadth edge' }, contract: { underlying: 'US.QQQ', expiry: '2026-12-04', strike: 610, option_type: 'PUT', exit_date: '2026-11-25' } };
  validateBrief({ ...brief(), candidates: [option] });
  validateBrief({ ...brief(), candidates: [{ ...candidate(), action: 'reduce_only_exit', side: 'SELL', exit_reason: 'Premium stop breached' }] });
  assert.throws(() => validateBrief({ ...brief(), candidates: [{ ...candidate(), side: 'SELL' }] }), /Side/);
});

test('session payload pins verified version and vault without schedules or shared files', () => {
  const request = prepareSession(brief(), 2, new Date('2026-11-23T14:45:00Z'));
  assert.deepEqual(request.create_session.agent, { type: 'agent', id: AUDITOR_ID, version: 2 });
  assert.equal(request.create_session.vault_ids.length, 1);
  assert.equal(request.create_session.metadata.eval, 'shadow-audit');
  assert(isShadowAuditSession(request.create_session));
  assert(isEvalSession(request.create_session));
  assert(!Object.hasOwn(request.create_session, 'resources'));
  assert(!Object.hasOwn(request.create_session, 'template_id'));
  const content = JSON.parse(request.events[0].content[0].text);
  assert.equal(content.launched_at, '2026-11-23T14:45:00.000Z');
  assert.equal(content.mode, 'shadow');
});

test('legacy auditor versions and off-peak violations do not prepare a run', () => {
  assert.throws(() => prepareSession(brief(), 1, new Date('2026-11-23T14:00:00Z')), /legacy/);
  for (const time of ['2026-11-23T00:00:00Z', '2026-11-23T13:59:59Z']) assert.throws(() => prepareSession(brief(), 2, new Date(time)), /cost consent/);
  prepareSession(brief(), 2, new Date('2026-11-23T23:59:59Z'));
  prepareSession(brief(), 2, new Date('2026-11-23T05:00:00Z'), true);
});

test('shadow identification works by template, title or metadata, without hiding production runs', () => {
  assert(isShadowAuditSession({ title: 'Shadow audit check' }));
  assert(isShadowAuditSession({ title: 'shadow-audit check' }));
  assert(isShadowAuditSession({ metadata: { shadow_audit: 'true' } }));
  assert(isShadowAuditSession({ title: 'Renamed UI audit', template: { id: 'tmpl_e5c7ff8fda4bb814c2f9aa2b' } }));
  assert(!isShadowAuditSession({ title: 'Moomoo US 30-min run', template: { id: 'tmpl_fb5363b4153e15ff356ee5f7' } }));
  assert(!isShadowAuditSession(null));
});

test('sync never fetches or appends shadow decisions even without eval metadata', async (t) => {
  const previousPat = process.env.QODER_PAT;
  process.env.QODER_PAT = 'test-only';
  t.after(() => { if (previousPat === undefined) delete process.env.QODER_PAT; else process.env.QODER_PAT = previousPat; });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls += 1;
    assert(String(url).includes('/sessions?'));
    return { ok: true, json: async () => ({ data: [
      { id: 'sess_test', title: 'shadow audit check' },
      { id: 'sess_ui', title: 'Review these candidates', template: { id: 'tmpl_e5c7ff8fda4bb814c2f9aa2b' } },
    ] }) };
  });
  const result = await syncCloudDecisions();
  assert.equal(result.skippedShadowAudits, 2);
  assert.equal(result.scanned, 0);
  assert.equal(result.appended, 0);
  assert.equal(calls, 1);
});

const wiringBaseline = () => {
  const bindings = {
    environment_id: 'env_00vo6qo4a2r5tyzcc67y',
    vaults: { vault_00vo6s0soahog9hx3l2u: { enabled: true } },
  };
  return {
    trader: { ...structuredClone(bindings), id: TRADER_TEMPLATE_ID, status: 'active', system: policy, multiagent: null, tools: [{ type: 'agent_toolset_20260401', enabled_tools: ['Read'] }] },
    shadow: {
      ...structuredClone(bindings), id: SHADOW_TEMPLATE_ID, status: 'active', ...buildConfig(policy, 2), model: 'auto', multiagent: null,
      managed_tool_config: { enabled_tools: [] },
      mcp_servers: [{ name: 'moomoo', type: 'url', url: 'https://mcp.moomoo.com/mcp' }],
      skills: [
        { type: 'custom', skill_id: 'skill_00vo7uv5gzmdc35inog8', version: '1794834594750464', enabled: true },
        { type: 'custom', skill_id: 'skill_00vo7wbfxgp343wjllfa', version: '1794834621888110', enabled: true },
      ],
    },
    schedule: {
      id: SCHEDULE_ID, template_id: TRADER_TEMPLATE_ID, initial_events_version: 12,
      trigger_policy: { expression: '15,45 9-15 * * 1-5', timezone: 'America/New_York', stop_at: '2026-11-28T00:00:00Z' },
      execution: { session_mode: 'new_session', max_concurrent_runs: 1, max_attempts: 1, timeout_ms: 900000 },
    },
  };
};

const verifyBaseline = ({ trader, shadow, schedule }) => verifyWiringBaseline(policy, trader, shadow, schedule);

test('Forward wiring targets the UI shadow template, not a Managed Agent reference', () => {
  const update = buildWiring(policy);
  assert.equal(update.template_id, TRADER_TEMPLATE_ID);
  assert.deepEqual(update.multiagent, { type: 'coordinator', agents: [{ type: 'agent', template_id: SHADOW_TEMPLATE_ID, name: 'shadow-auditor' }] });
  assert.deepEqual(Object.keys(update).sort(), ['idempotency_key', 'multiagent', 'system', 'template_id']);
  assert(!isShadowAuditSession({ title: 'Moomoo US 30-min run', template: { id: update.template_id } }));
  assert.deepEqual(buildWiring(policy), update);
});

test('wiring inserts orchestration without deleting or changing any production policy byte', () => {
  const { system } = buildWiring(policy);
  let restored = system;
  for (const { text } of INSERTIONS) {
    assert.equal(restored.split(text).length, 2);
    restored = restored.replace(text, '');
  }
  assert.equal(restored, policy);
  assert.throws(() => buildWiring(`${policy}\n`), /policy changed/);
});

test('checkpoint specifies independent verdicts, one neutral batch and fresh production gates', () => {
  const { system } = buildWiring(policy);
  assert(system.indexOf('SHADOW ORDERING:') < system.indexOf('5. GATE\n'));
  assert(system.indexOf('SHADOW CHECKPOINT (advisory only)') > system.indexOf('5. GATE\n'));
  assert(system.indexOf('SHADOW CHECKPOINT (advisory only)') < system.indexOf('6. EXECUTION (executor role)\n'));
  for (const text of [
    'before invoking the independent shadow auditor',
    'at most one independent child audit per run',
    'batching up to three',
    'including production rejections',
    'not production SHRINK/re-slice quantities',
    'No thesis, narrative, prior verdict, score, gate, account balances, transcripts, tool traces or shared-file handoff',
    'refresh your own sim_trade_* account/positions/order commitments, quotes and stage-5 basket gate',
    'Gate re-tests never repeat the checkpoint',
    'unequal assessed sizes are different_size',
    'current_reevaluation',
    'No child output goes to the production decision log or Telegram',
  ]) assert(system.includes(text), text);
});

test('shadow failures never gain authority and required exits bypass optional waiting', () => {
  const { system } = buildWiring(policy);
  for (const text of [
    'Shadow PASS cannot authorize anything',
    'cannot by itself veto or resize a trade',
    'Required reduce-only exits bypass this checkpoint',
    'No child on closed/pre-market, DE-RISK, N=1, no-candidate or state-only/no-delegation runs',
    'Never delay a required stop, trim or other reduce-only exit',
    'if those are unavailable, mark shadow unavailable and continue without delegating',
    'at most 90 seconds of total result waiting',
    'A wait timeout is not child cancellation',
    'no retries, follow-up persuasion or repair loop',
    'not approval or a production rejection',
    'not_covered rather than suppressing research',
  ]) assert(system.includes(text), text);
});

test('live baseline checks detect configuration, permission, binding and schedule drift', () => {
  const baseline = wiringBaseline();
  const before = structuredClone(baseline);
  verifyBaseline(baseline);
  assert.deepEqual(baseline, before);
  const mutations = [
    (b) => { b.trader.system += '\n'; },
    (b) => { b.trader.multiagent = { type: 'coordinator', agents: [{ type: 'self' }] }; },
    (b) => { b.trader.tools = []; },
    (b) => { b.shadow.system += '\n'; },
    (b) => { b.shadow.tools[1].permission_policy.type = 'always_allow'; },
    (b) => { b.shadow.skills[0].version = 'latest'; },
    (b) => { b.shadow.multiagent = { type: 'coordinator', agents: [{ type: 'self' }] }; },
    (b) => { b.shadow.managed_tool_config.enabled_tools.push('create_forward_schedule'); },
    (b) => { b.shadow.vaults = {}; },
    (b) => { b.schedule.trigger_policy.expression = '0 10 * * 1-5'; },
    (b) => { b.schedule.trigger_policy.stop_at = null; },
    (b) => { b.schedule.execution.max_concurrent_runs = 2; },
  ];
  for (const mutate of mutations) {
    const changed = structuredClone(baseline);
    mutate(changed);
    assert.throws(() => verifyBaseline(changed));
  }
});

test('advisory objects cannot masquerade as production decisions', () => {
  const fill = { ts: '2026-11-23T15:00:00Z', symbol: 'US.SPY', side: 'BUY', qty: 1, price: 100, status: 'executed', actor: 'executor' };
  const rows = [{ candidate_id: 'equity-1', symbol: 'US.SPY', production_verdict: 'SHRINK', shadow_verdict: 'KILL', comparison: 'disagree' }];
  const text = [
    { kind: 'shadow_comparison', order_authority: false, audit_status: 'complete', rows },
    { ...fill, kind: 'shadow_comparison' },
    { ...fill, mode: 'shadow' },
    { ...fill, order_authority: false },
    fill,
  ].map((value) => JSON.stringify(value)).join('\n');
  assert.deepEqual(extractDecisions(text), [fill]);
});

test('cross-thread messages never enter the production message stream consumed by sync and Telegram', async (t) => {
  const fill = JSON.stringify({ symbol: 'US.SPY', side: 'BUY', qty: 1, price: 100, status: 'executed' });
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ data: [
    { type: 'agent.thread_message_sent', content: [{ type: 'text', text: fill }] },
    { type: 'agent.thread_message_received', from_agent_name: 'shadow-auditor', content: [{ type: 'text', text: fill }] },
    { type: 'agent.message', content: [{ type: 'text', text: 'Production report: no orders.' }] },
    { type: 'session.status_idle', stop_reason: { type: 'end_turn' } },
  ], has_more: false }) }));
  const result = await readSessionMessages('sess_test');
  assert.deepEqual(result.messages, ['Production report: no orders.']);
  assert.deepEqual(extractDecisions(result.messages.join('\n')), []);
  assert.equal(result.complete, true);
});

test('only whole-session completion qualifies; child idle or pending confirmations do not', async (t) => {
  let event;
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ data: [event], has_more: false }) }));
  for (const [value, expected] of [
    [{ type: 'session.thread_status_idle', session_thread_id: 'sthr_shadow' }, false],
    [{ type: 'session.status_idle', stop_reason: { type: 'requires_action' } }, false],
    [{ type: 'session.status_idle', stop_reason: { type: 'end_turn' } }, true],
    [{ type: 'session.status_idle' }, true],
    [{ type: 'session.status_completed' }, true],
    [{ type: 'session.status_running' }, false],
  ]) {
    event = value;
    assert.equal((await readSessionMessages('sess_test')).complete, expected, JSON.stringify(value));
  }
});

test('an unfinished event stream cannot mark a run complete at the pagination limit', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return { ok: true, json: async () => ({ data: [{ type: 'session.status_idle' }], has_more: true, last_id: `evt_${calls}` }) };
  });
  assert.equal((await readSessionMessages('sess_test')).complete, false);
  assert.equal(calls, 20);
});
