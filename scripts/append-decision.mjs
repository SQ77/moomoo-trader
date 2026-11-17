import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const { appendDecision } = await import('../server/store.mjs');

const args = process.argv.slice(2);
const flags = {};
for (let i = 0; i < args.length; i += 1) {
  if (!args[i].startsWith('--')) continue;
  const key = args[i].slice(2);
  const next = args[i + 1];
  if (next !== undefined && !next.startsWith('--')) {
    flags[key] = next;
    i += 1;
  } else {
    flags[key] = true;
  }
}

let input;
if (flags.json) {
  try {
    input = JSON.parse(flags.json);
  } catch (err) {
    console.error(`invalid --json payload: ${err.message}`);
    process.exit(1);
  }
} else {
  input = flags;
}

try {
  const entry = appendDecision(input);
  console.log(JSON.stringify(entry));
} catch (err) {
  console.error(err.message);
  console.error('usage: npm run decision -- --action buy --symbol US.AAPL --qty 10 --price 180.5 --status rejected --reason "spread too wide" --agent executor');
  process.exit(1);
}
