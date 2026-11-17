import { resolve } from 'node:path';

export const ROOT = resolve(import.meta.dirname, '..');

export function dataDir() {
  return process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : resolve(ROOT, 'data');
}

export function dataFile(name) {
  return resolve(dataDir(), name);
}

export function publicDir() {
  return resolve(ROOT, 'public');
}
