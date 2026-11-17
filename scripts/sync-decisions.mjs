import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const { syncCloudDecisions } = await import('../server/cloudsync.mjs');

const sessions = Number(process.argv.find((arg) => arg.startsWith('--sessions='))?.split('=')[1]) || 10;
const result = await syncCloudDecisions({ sessions });
console.log(JSON.stringify(result));
process.exitCode = result.error ? 1 : 0;
