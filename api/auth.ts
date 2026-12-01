import type { IncomingMessage, ServerResponse } from 'node:http';
import { createAuthApp } from '../portal-auth.ts';

const app = createAuthApp(true);
const actions = new Set(['status', 'login', 'setup', 'me', 'logout']);

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const action = url.pathname.startsWith('/api/auth/')
    ? url.pathname.slice('/api/auth/'.length)
    : url.searchParams.get('action');

  if (!action || !actions.has(action)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Giriş işlemi bulunamadı.' }));
    return;
  }

  req.url = '/api/auth/' + action;
  app(req, res);
}
