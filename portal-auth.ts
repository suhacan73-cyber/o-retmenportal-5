import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';



// Ephemeral fallback secret for token signing when SESSION_SECRET env is not provided
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredCredential {
  username: string;
  salt: string;
  hash: string;
}

let claimedCredential: StoredCredential | null = null;
const revokedTokens = new Set<string>();
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvCredentials(): { username: string; passcode: string } | null {
  const username = (process.env.PORTAL_USERNAME || '').trim();
  const passcode = (process.env.PORTAL_PASSCODE || '').trim();
  if (!username || !passcode) return null;
  return { username, passcode };
}

function isSetupRequired(): boolean {
  return !getEnvCredentials() && !claimedCredential;
}

function signSessionToken(username: string): string {
  const payload = {
    sub: username,
    jti: crypto.randomUUID(),
    exp: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifySessionToken(token: string): { sub: string; jti: string; exp: number } | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  if (!safeEqualText(signature, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as { sub?: string; jti?: string; exp?: number };
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) return null;
    return { sub: parsed.sub, jti: parsed.jti || '', exp: parsed.exp };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const auth = req.headers.authorization;
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = failedAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) return true;
  return entry.count < 10;
}

function recordFailedAttempt(clientKey: string): void {
  const now = Date.now();
  const entry = failedAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    failedAttempts.set(clientKey, { count: 1, resetAt: now + 5 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function createAuthApp(requiresEnvironment: boolean) {
  const app = express();
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (requiresEnvironment && (!getEnvCredentials() || !process.env.SESSION_SECRET?.trim())) {
      res.status(503).json({ error: 'Giriş ayarları eksik. Sunucu ortam değişkenlerini kontrol edin.' });
      return;
    }
    next();
  });
  app.use(express.json({ limit: '64kb' }));

  // Auth status endpoint
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envCreds = getEnvCredentials();
    res.json({
      needsSetup: isSetupRequired(),
      configuredViaEnv: Boolean(envCreds),
    });
  });

  // One-time first-run setup endpoint (locked once claimed or when env passcode is configured)
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    if (!isSetupRequired()) {
      res.status(403).json({
        error: 'Kurulum zaten tamamlanmış. Lütfen kullanıcı adı ve şifre ile giriş yapın.',
      });
      return;
    }

    const body = (req.body ?? {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (username.length < 2 || username.length > 64) {
      res.status(400).json({ error: 'Kullanıcı adı 2 ile 64 karakter arasında olmalıdır.' });
      return;
    }

    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Şifre en az 4 karakter olmalıdır.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(password, salt);
    claimedCredential = { username, salt, hash };

    const token = signSessionToken(username);
    res.json({
      token,
      user: {
        username,
        displayName: 'Hasibe Öğretmen',
        role: 'Eğitmen',
      },
    });
  });

  // Login endpoint
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientKey = req.ip || 'local';
    if (!checkRateLimit(clientKey)) {
      res.status(429).json({
        error: 'Çok fazla hatalı deneme yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.',
      });
      return;
    }

    if (isSetupRequired()) {
      res.status(409).json({
        error: 'Henüz ilk kurulum yapılmamış. Lütfen önce kullanıcı adı ve şifre belirleyin.',
      });
      return;
    }

    const body = (req.body ?? {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Kullanıcı adı ve şifre alanları zorunludur.' });
      return;
    }

    const envCreds = getEnvCredentials();
    let isValid = false;
    let verifiedUsername = username;

    if (envCreds) {
      const userOk = safeEqualText(
        username.toLowerCase(),
        envCreds.username.toLowerCase()
      );
      const passOk = safeEqualText(password, envCreds.passcode);
      isValid = userOk && passOk;
      verifiedUsername = envCreds.username;
    } else if (claimedCredential) {
      const userOk = safeEqualText(
        username.toLowerCase(),
        claimedCredential.username.toLowerCase()
      );
      const candidateHash = hashPassword(password, claimedCredential.salt);
      const passOk = safeEqualText(candidateHash, claimedCredential.hash);
      isValid = userOk && passOk;
      verifiedUsername = claimedCredential.username;
    }

    if (!isValid) {
      recordFailedAttempt(clientKey);
      res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
      return;
    }

    failedAttempts.delete(clientKey);
    const token = signSessionToken(verifiedUsername);
    res.json({
      token,
      user: {
        username: verifiedUsername,
        displayName: 'Hasibe Öğretmen',
        role: 'Eğitmen',
      },
    });
  });

  // Session verification endpoint
  app.get('/api/auth/me', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const session = verifySessionToken(token);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      user: {
        username: session.sub,
        displayName: 'Hasibe Öğretmen',
        role: 'Eğitmen',
      },
    });
  });

  // Logout endpoint
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      revokedTokens.add(token);
    }
    res.json({ ok: true });
  });

  return app;
}
