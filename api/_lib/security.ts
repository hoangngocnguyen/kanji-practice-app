import crypto from 'node:crypto';

interface RateLimitBucketEntry {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_STORE = new Map<string, RateLimitBucketEntry>();
const MAX_STORE_ENTRIES = 10000;

const DEFAULT_PRODUCTION_ORIGINS = [
  'https://luyenkanji.vercel.app',
  'https://www.luyenkanji.vercel.app',
];

const DEV_LOCAL_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

function normalizeOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

function getConfiguredAllowedOrigins(): Set<string> {
  const allowed = new Set<string>(DEFAULT_PRODUCTION_ORIGINS);

  const envOrigins = [
    process.env.ALLOWED_ORIGINS,
    process.env.VITE_APP_URL,
  ]
    .filter(Boolean)
    .join(',')
    .split(',');

  for (const item of envOrigins) {
    const cleaned = normalizeOrigin(item);
    if (cleaned && /^https?:\/\//i.test(cleaned)) {
      allowed.add(cleaned);
    }
  }

  for (const hostEnv of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    const h = (hostEnv || '').trim();
    if (h) {
      allowed.add(normalizeOrigin(h.startsWith('http') ? h : `https://${h}`));
    }
  }

  if (
    process.env.NODE_ENV !== 'production' ||
    process.env.ALLOW_LOCALHOST_CORS === '1'
  ) {
    for (const devOrigin of DEV_LOCAL_ORIGINS) {
      allowed.add(devOrigin);
    }
  }

  return allowed;
}

function getAllowedExtensionIds(): Set<string> {
  const raw = (process.env.ALLOWED_EXTENSION_IDS || '').trim();
  const ids = new Set<string>();
  if (!raw) return ids;
  for (const part of raw.split(',')) {
    const id = part.trim().toLowerCase();
    if (/^[a-p]{32}$/.test(id) || /^[a-z0-9_-]{16,64}$/i.test(id)) {
      ids.add(id);
    }
  }
  return ids;
}

function extractRequestHost(req: any): string {
  const forwardedHost = req?.headers?.['x-forwarded-host'];
  const rawHost = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost || req?.headers?.host || '';
  return String(rawHost).split(',')[0].trim().toLowerCase();
}

export function isOriginAllowed(
  originRaw: string | undefined,
  req?: any,
  options?: { allowChromeExtension?: boolean }
): boolean {
  if (!originRaw) return true;
  const origin = normalizeOrigin(originRaw);
  if (!origin || origin === 'null') return false;

  if (origin.startsWith('chrome-extension://')) {
    const extId = origin.slice('chrome-extension://'.length).split('/')[0].toLowerCase();
    if (options?.allowChromeExtension && /^[a-p]{32}$/.test(extId)) {
      return true;
    }
    const allowedExts = getAllowedExtensionIds();
    return allowedExts.has(extId);
  }

  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }

  const reqHost = extractRequestHost(req);
  if (reqHost && parsed.host.toLowerCase() === reqHost) {
    return true;
  }

  const allowed = getConfiguredAllowedOrigins();
  return allowed.has(origin);
}

export function applySecurityHeaders(
  req: any,
  res: any,
  options: { isHtml?: boolean; allowAiStudioFrame?: boolean } = {}
) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
  );

  const isHttps =
    process.env.NODE_ENV === 'production' ||
    String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase() === 'https';
  if (isHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  if (options.isHtml) {
    if (options.allowAiStudioFrame) {
      res.setHeader(
        'Content-Security-Policy',
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com;"
      );
    } else {
      res.setHeader('X-Frame-Options', 'DENY');
    }
  } else {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  }
}

export function applyCorsHeaders(
  req: any,
  res: any,
  options: {
    methods?: string;
    headers?: string;
    noStore?: boolean;
    allowChromeExtension?: boolean;
  } = {}
): boolean {
  applySecurityHeaders(req, res, { isHtml: false });

  if (options.noStore !== false) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }

  res.setHeader('Vary', 'Origin');

  const rawOrigin = req?.headers?.origin;
  const originHeader = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;

  if (originHeader) {
    if (isOriginAllowed(originHeader, req, { allowChromeExtension: options.allowChromeExtension })) {
      res.setHeader('Access-Control-Allow-Origin', normalizeOrigin(originHeader));
      res.setHeader(
        'Access-Control-Allow-Methods',
        options.methods || 'GET, POST, PUT, DELETE, OPTIONS'
      );
      res.setHeader(
        'Access-Control-Allow-Headers',
        options.headers || 'Content-Type, Authorization, X-Arena-Token'
      );
      res.setHeader('Access-Control-Max-Age', '86400');
      return true;
    }
    return false;
  }

  return true;
}

export function guardApiOriginAndOptions(
  req: any,
  res: any,
  options: {
    methods?: string;
    headers?: string;
    noStore?: boolean;
    allowChromeExtension?: boolean;
  } = {}
): 'handled' | 'ok' {
  const originOk = applyCorsHeaders(req, res, options);

  if (req.method === 'OPTIONS') {
    if (!originOk) {
      res.status(403).json({
        error: 'Nguồn gốc truy cập không được phép.',
        code: 'ORIGIN_NOT_ALLOWED',
      });
      return 'handled';
    }
    res.status(200).end();
    return 'handled';
  }

  const method = String(req.method || 'GET').toUpperCase();
  if (!originOk && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    res.status(403).json({
      error: 'Nguồn gốc truy cập không được phép.',
      code: 'ORIGIN_NOT_ALLOWED',
    });
    return 'handled';
  }

  return 'ok';
}

export function getClientIp(req: any): string {
  const candidates = [
    req?.headers?.['x-vercel-forwarded-for'],
    req?.headers?.['cf-connecting-ip'],
    req?.headers?.['x-real-ip'],
    req?.headers?.['x-forwarded-for'],
    req?.ip,
    req?.socket?.remoteAddress,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const raw = Array.isArray(candidate) ? candidate[0] : String(candidate);
    const first = raw.split(',')[0]?.trim() || '';
    if (first) {
      return first.replace(/^::ffff:/i, '').slice(0, 64);
    }
  }
  return 'unknown';
}

function pruneRateLimitStore(now: number) {
  if (RATE_LIMIT_STORE.size < MAX_STORE_ENTRIES) return;
  for (const [k, v] of RATE_LIMIT_STORE.entries()) {
    if (v.resetAt <= now) {
      RATE_LIMIT_STORE.delete(k);
    }
  }
  if (RATE_LIMIT_STORE.size >= MAX_STORE_ENTRIES) {
    const toRemove = Math.ceil(MAX_STORE_ENTRIES * 0.25);
    let removed = 0;
    for (const k of RATE_LIMIT_STORE.keys()) {
      RATE_LIMIT_STORE.delete(k);
      removed += 1;
      if (removed >= toRemove) break;
    }
  }
}

export interface RateLimitOptions {
  bucket: string;
  max: number;
  windowMs: number;
  keySuffix?: string;
  message?: string;
}

export function enforceRateLimit(
  req: any,
  res: any,
  options: RateLimitOptions
): boolean {
  const now = Date.now();
  pruneRateLimitStore(now);

  const ip = getClientIp(req);
  const key = options.keySuffix
    ? `${options.bucket}:${options.keySuffix}`
    : `${options.bucket}:ip:${ip}`;

  let entry = RATE_LIMIT_STORE.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + options.windowMs };
  }

  entry.count += 1;
  RATE_LIMIT_STORE.set(key, entry);

  const remaining = Math.max(0, options.max - entry.count);
  const resetEpochSec = Math.ceil(entry.resetAt / 1000);

  res.setHeader('X-RateLimit-Limit', String(options.max));
  res.setHeader('X-RateLimit-Remaining', String(remaining));
  res.setHeader('X-RateLimit-Reset', String(resetEpochSec));

  if (entry.count > options.max) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error:
        options.message ||
        'Bạn thao tác quá nhanh hoặc vượt quá giới hạn truy cập tạm thời. Vui lòng thử lại sau ít giây.',
      code: 'RATE_LIMITED',
      retryAfterSec,
    });
    return false;
  }

  return true;
}

function getArenaSigningKey(): Buffer {
  const baseSecret =
    (process.env.ARENA_HMAC_SECRET || '').trim() ||
    (process.env.SUPABASE_SECRET_KEY || '').trim() ||
    (process.env.CRON_SECRET || '').trim();
  if (!baseSecret) {
    throw new Error('Arena signing secret is not configured.');
  }
  return crypto.createHmac('sha256', baseSecret).update('neko-arena-v1').digest();
}

export function signArenaPlayerToken(
  roomId: string,
  playerId: string,
  ttlMs = 24 * 60 * 60 * 1000
): string {
  const payload = Buffer.from(
    JSON.stringify({
      r: roomId,
      p: playerId,
      exp: Date.now() + ttlMs,
    }),
    'utf8'
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', getArenaSigningKey())
    .update(payload)
    .digest('base64url');

  return `v1.${payload}.${sig}`;
}

export function verifyArenaPlayerToken(
  token: string,
  roomId: string,
  playerId: string
): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;

  const [, payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getArenaSigningKey())
      .update(payloadB64)
      .digest('base64url');

    const a = Buffer.from(sigB64, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }

    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (
      !decoded ||
      decoded.r !== roomId ||
      decoded.p !== playerId ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function escapeIlikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
