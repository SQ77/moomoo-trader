import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const { fetchAccount } = await import('../server/moomoo.mjs');
const { appendEquity } = await import('../server/store.mjs');

const account = await fetchAccount();
if (account.degraded) console.error(`warning: ${account.error}`);
if (account.source === 'cli') appendEquity(account, 0);

console.log(JSON.stringify({
  source: account.source,
  account: account.account,
  totalAsset: account.funds?.totalAsset ?? null,
  positions: account.positions.length,
  orders: account.orders.length,
  fetchedAt: account.fetchedAt,
}, null, 2));
