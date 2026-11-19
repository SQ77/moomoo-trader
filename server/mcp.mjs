import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dataDir, dataFile } from './paths.mjs';

const DEFAULT_ENDPOINT = 'https://mcp.moomoo.com/mcp';
const DEFAULT_TOKEN_ENDPOINT = 'https://webapi.moomoo.com/oauth2/token';
const PROTOCOL_VERSION = '2025-06-18';

export const tokenFile = () => dataFile('.moomoo-mcp-tokens.json');
export const endpoint = () => (process.env.MOOMOO_MCP_URL || DEFAULT_ENDPOINT).trim();

export function readTokens() {
  try {
    return JSON.parse(readFileSync(tokenFile(), 'utf8'));
  } catch {
    return null;
  }
}

export function saveTokens(tokens) {
  mkdirSync(dataDir(), { recursive: true });
  writeFileSync(tokenFile(), JSON.stringify(tokens, null, 2));
}

export function mcpAvailable() {
  if (String(process.env.MOOMOO_MCP || '').toLowerCase() === 'off') return false;
  return Boolean(process.env.MOOMOO_MCP_TOKEN) || existsSync(tokenFile());
}

async function tokenRequest(params) {
  const stored = readTokens();
  const url = stored?.token_endpoint || DEFAULT_TOKEN_ENDPOINT;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  if (!res.ok || !json?.access_token) {
    const detail = json?.error_description || json?.error || text.slice(0, 200);
    throw new Error(`token endpoint ${res.status}: ${detail}`);
  }
  return json;
}

export async function getAccessToken({ forceRefresh = false } = {}) {
  if (process.env.MOOMOO_MCP_TOKEN) {
    if (!forceRefresh) return process.env.MOOMOO_MCP_TOKEN;
    throw new Error('MOOMOO_MCP_TOKEN was rejected — unset it and run npm run mcp-login');
  }
  const tokens = readTokens();
  if (!tokens?.access_token && !tokens?.refresh_token) {
    throw new Error('not logged in — run npm run mcp-login');
  }
  if (!forceRefresh && tokens.access_token && (!tokens.expires_at || Date.now() < tokens.expires_at - 60000)) {
    return tokens.access_token;
  }
  if (!tokens.refresh_token) {
    throw new Error('access token expired and no refresh token — run npm run mcp-login');
  }
  const params = { grant_type: 'refresh_token', refresh_token: tokens.refresh_token };
  if (tokens.client_id) params.client_id = tokens.client_id;
  if (tokens.resource) params.resource = tokens.resource;
  const fresh = await tokenRequest(params);
  saveTokens({
    ...tokens,
    access_token: fresh.access_token,
    refresh_token: fresh.refresh_token || tokens.refresh_token,
    expires_at: Date.now() + (Number(fresh.expires_in) || 3600) * 1000,
  });
  return fresh.access_token;
}

function parseMessages(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {}
  }
  const out = [];
  for (const line of trimmed.split(/\r?\n/)) {
    if (!line.startsWith('data:')) continue;
    const raw = line.slice(5).trim();
    if (!raw || raw === '[DONE]') continue;
    try {
      const parsed = JSON.parse(raw);
      out.push(...(Array.isArray(parsed) ? parsed : [parsed]));
    } catch {}
  }
  return out;
}

async function post(payload, { token, sessionId, protocolVersion }) {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Authorization: `Bearer ${token}`,
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;
  if (protocolVersion) headers['MCP-Protocol-Version'] = protocolVersion;
  const res = await fetch(endpoint(), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(25000),
  });
  const text = await res.text();
  return { res, text, sessionId: res.headers.get('mcp-session-id') || sessionId || null };
}

let sessionCache = null;

async function connect(tokenOverride) {
  const token = tokenOverride || (await getAccessToken());
  const id = 0;
  const { res, text, sessionId } = await post(
    {
      jsonrpc: '2.0',
      id,
      method: 'initialize',
      params: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'moomoo-dashboard', version: '0.1.0' },
      },
    },
    { token },
  );
  if (res.status === 401) {
    const error = new Error('unauthorized');
    error.code = 401;
    throw error;
  }
  const message = parseMessages(text).find((item) => item?.id === id);
  if (!res.ok || !message?.result) {
    throw new Error(`initialize failed (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  const protocolVersion = message.result.protocolVersion || PROTOCOL_VERSION;
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' }, { token, sessionId, protocolVersion });
  return { token, sessionId, protocolVersion, nextId: 1 };
}

export async function callTool(name, args = {}) {
  let session = sessionCache;
  if (!session) {
    session = await connect();
    sessionCache = session;
  }
  const run = async (active) => {
    const id = active.nextId;
    active.nextId += 1;
    const { res, text, sessionId } = await post(
      { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } },
      active,
    );
    if (res.status === 401) {
      const error = new Error('unauthorized');
      error.code = 401;
      throw error;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
    if (sessionId) active.sessionId = sessionId;
    const message = parseMessages(text).find((item) => item?.id === id);
    if (!message) throw new Error('empty MCP response');
    if (message.error) throw new Error(`${name}: ${message.error.message} (${message.error.code})`);
    return message.result;
  };

  let result;
  try {
    result = await run(session);
  } catch (err) {
    if (err.code !== 401) throw err;
    sessionCache = null;
    const token = await getAccessToken({ forceRefresh: true }).catch((refreshErr) => {
      throw new Error(`${refreshErr.message}`);
    });
    session = await connect(token);
    sessionCache = session;
    result = await run(session);
  }
  return unwrap(result);
}

function unwrap(result) {
  if (result?.structuredContent) return result.structuredContent;
  const text = (result?.content ?? [])
    .filter((part) => part?.type === 'text')
    .map((part) => part.text)
    .join('\n')
    .trim();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}
