import { createHash, randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';
import { endpoint, saveTokens } from '../server/mcp.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const args = process.argv.slice(2);
const param = (name, fallback) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;

const port = Number(param('port', '8788'));
const redirectUri = `http://127.0.0.1:${port}/callback`;
const resource = new URL(endpoint()).origin;
// Handbook: select Market Data only, never Accounts & Orders or Trade Execution.
const scope = param('scope', 'quote:read');

const metadataUrl = `${resource}/.well-known/oauth-authorization-server`;

const base64url = (buffer) => buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function getJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  if (!res.ok || !json) throw new Error(`${url} → HTTP ${res.status}: ${text.slice(0, 200)}`);
  return json;
}

async function postForm(url, params) {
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
  if (!res.ok || !json) throw new Error(`${url} → HTTP ${res.status}: ${text.slice(0, 300)}`);
  return json;
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  if (!res.ok || !json) throw new Error(`${url} → HTTP ${res.status}: ${text.slice(0, 300)}`);
  return json;
}

const openInBrowser = (url) => {
  if (process.platform === 'win32') {
    execFile('cmd', ['/c', 'start', '', url], { windowsHide: true }, () => {});
  } else if (process.platform === 'darwin') {
    execFile('open', [url], () => {});
  } else {
    execFile('xdg-open', [url], () => {});
  }
};

const server = await getJson(metadataUrl);
if (!server.registration_endpoint) throw new Error('authorization server does not support dynamic client registration');

const registration = await postJson(server.registration_endpoint, {
  client_name: 'moomoo-dashboard',
  redirect_uris: [redirectUri],
  grant_types: ['authorization_code', 'refresh_token'],
  response_types: ['code'],
  token_endpoint_auth_method: 'none',
  scope,
});
const clientId = registration.client_id;
if (!clientId) throw new Error(`registration returned no client_id: ${JSON.stringify(registration).slice(0, 200)}`);

const verifier = base64url(randomBytes(48));
const challenge = base64url(createHash('sha256').update(verifier).digest());
const state = base64url(randomBytes(16));

const authorizeUrl = new URL(server.authorization_endpoint);
authorizeUrl.searchParams.set('response_type', 'code');
authorizeUrl.searchParams.set('client_id', clientId);
authorizeUrl.searchParams.set('redirect_uri', redirectUri);
authorizeUrl.searchParams.set('code_challenge', challenge);
authorizeUrl.searchParams.set('code_challenge_method', 'S256');
authorizeUrl.searchParams.set('state', state);
authorizeUrl.searchParams.set('resource', resource);
if (scope) authorizeUrl.searchParams.set('scope', scope);

console.log(`client_id: ${clientId}`);
console.log(`redirect:  ${redirectUri}`);
console.log(`\nOpen this URL and approve access to the moomoo MCP:\n\n${authorizeUrl.toString()}\n`);
openInBrowser(authorizeUrl.toString());

const code = await new Promise((resolvePromise, rejectPromise) => {
  const timer = setTimeout(() => {
    httpServer.close();
    rejectPromise(new Error('timed out after 300s waiting for the browser callback'));
  }, 300000);
  const httpServer = createServer((req, res) => {
    const url = new URL(req.url, redirectUri);
    if (url.pathname !== '/callback') {
      res.writeHead(404).end('not found');
      return;
    }
    const error = url.searchParams.get('error');
    const returnedState = url.searchParams.get('state');
    const returnedCode = url.searchParams.get('code');
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    if (error) {
      res.end(`authorization failed: ${error}`);
      clearTimeout(timer);
      httpServer.close();
      rejectPromise(new Error(`authorization failed: ${error} — ${url.searchParams.get('error_description') ?? ''}`));
      return;
    }
    if (returnedState !== state) {
      res.end('state mismatch');
      clearTimeout(timer);
      httpServer.close();
      rejectPromise(new Error('state mismatch on the authorization callback'));
      return;
    }
    res.end('moomoo MCP login complete — you can close this tab.');
    clearTimeout(timer);
    httpServer.close();
    resolvePromise(returnedCode);
  });
  httpServer.listen(port, '127.0.0.1', () => {
    console.log(`waiting for the callback on ${redirectUri} (5 min timeout)`);
  });
  httpServer.on('error', (err) => {
    clearTimeout(timer);
    rejectPromise(err);
  });
});

if (!code) throw new Error('no authorization code returned');

const tokens = await postForm(server.token_endpoint, {
  grant_type: 'authorization_code',
  code,
  redirect_uri: redirectUri,
  client_id: clientId,
  code_verifier: verifier,
  resource,
});

saveTokens({
  access_token: tokens.access_token,
  refresh_token: tokens.refresh_token ?? null,
  expires_at: Date.now() + (Number(tokens.expires_in) || 3600) * 1000,
  scope: tokens.scope ?? scope,
  client_id: clientId,
  token_endpoint: server.token_endpoint,
  authorization_endpoint: server.authorization_endpoint,
  resource,
  obtained_at: new Date().toISOString(),
});

console.log(`saved tokens to data/.moomoo-mcp-tokens.json (expires in ${Number(tokens.expires_in) || 3600}s, refresh token ${tokens.refresh_token ? 'present' : 'absent'})`);
