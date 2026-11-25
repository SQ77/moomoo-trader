import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

// r41: repair the stale risk-envelope wording in the trader template `description`.
// The line still reads "$50k cash floor and $50k deployment cap" — true until r8, wrong since
// r38 widened the live envelope to cash >= USD 35,000 and deployed MV <= USD 65,000.
// Only `description` is written; `system`, model, tools, skills, vault and the schedule are untouched.
//   node scripts/desc-fix-r41.mjs            -> read the live template/agent description
//   node scripts/desc-fix-r41.mjs --apply    -> POST { description } to the template
//   node scripts/desc-fix-r41.mjs --verify   -> re-read and compare against the intended text

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const base = (process.env.QODER_FORWARD_BASE || 'https://api.qoder.com/api/v1/forward').replace(/\/+$/, '');
const pat = (process.env.QODER_PAT || '').trim();

async function call(method, path, body) {
  if (!pat) throw new Error('QODER_PAT is not set in .env');
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
  });
  const raw = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${method} ${path}: ${raw.slice(0, 600)}`);
  const json = JSON.parse(raw);
  return json.data ?? json.item ?? json;
}

const current = 'US paper-trading agent for moomoo account 5830038: researcher -> red team -> gate -> executor, 14 runs a weekday from 09:45 to 15:45 ET, limit orders only, $50k cash floor and $50k deployment cap, long single-leg options only.';
const intended = 'US paper-trading agent for moomoo account 5830038: researcher -> red team -> gate -> executor, 14 runs a weekday from 09:45 to 15:45 ET, limit orders only, $35k cash floor and $65k deployment cap, long single-leg options only.';

const t = await call('GET', `/templates/${templateId}`);
const live = t.description || '';
console.log(`live template description (${live.length} chars):\n${live}`);
console.log(`\nupdated_at ${t.updated_at} | model ${t.model?.id ?? t.model} | system ${(t.system || '').length} chars | tools ${JSON.stringify(t.tools?.map?.((x) => x.type ?? x))} ` +
  `| skills ${t.skills?.length} | multiagent ${t.multiagent ? 'SET' : 'null'} | ` +
  `environment ${t.environment_id} | vaults ${JSON.stringify(t.vaults)} | mcp ${JSON.stringify(t.mcp_servers)}`);

if (process.argv.includes('--verify')) {
  console.log(`\nmatches intended: ${live === intended}`);
  if (live !== intended) process.exitCode = 1;
} else if (live === intended) {
  console.log('\nalready repaired - nothing to write');
} else if (process.argv.includes('--apply')) {
  if (live !== current) {
    throw new Error(`live description differs from the recorded stale text - re-read before writing:\n${live}`);
  }
  const out = await call('POST', `/templates/${templateId}`, { description: intended, idempotency_key: 'r41-template-description-envelope' });
  console.log(`\napplied: description ${out?.description?.length ?? 'unknown'} chars, updated_at ${out?.updated_at}`);
} else if (process.argv.includes('--verify')) {
  console.log(`\nmatches intended: ${live === intended}`);
  if (live !== intended) process.exitCode = 1;
} else {
  console.log(`\ndry run. intended (${intended.length} chars):\n${intended}`);
}
