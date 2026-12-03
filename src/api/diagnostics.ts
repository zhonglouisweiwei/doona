import {ApiError, LocalError, type OperationRef} from './error';

// The last API failures and unknown operation outcomes, kept in memory only so a person can copy them into a bug report
// without opening the browser console. Request bodies and configuration text are never stored.
export type Diagnostic = {
  time: string;
  request: {method: string; path: string} | null;
  headers: Record<string, string> | null;
  attempts: number;
  status: number | null;
  code: string | null;
  message: string;
  details: unknown;
  requestId: string | null;
  operation: OperationRef | null;
};

export const DIAGNOSTICS_LIMIT = 20;
let ring: Diagnostic[] = [];
const listeners = new Set<() => void>();

export const diagnostics = {
  snapshot: () => ring,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  clear() {
    ring = [];
    listeners.forEach(listener => listener());
  }
};

const SECRET_KEY = /secret|token|password|passwd|authorization|credential|cookie|api[_-]?key|private/i;
// Keys that carry what the person wrote or the backend echoed back, not what went wrong.
const BODY_KEY = /^(content|body|text|source_text|config|candidate)$/i;
// Proxy node share-link schemes whose payload may embed passwords, UUIDs, keys or base64 credentials without `@`.
const PROXY_LINK = /\b((?:vmess|vless|ss|ssr|trojan|hysteria2?|hy2|tuic|anytls|juicity|socks(?:4a?|5h?)?|wireguard|wg):\/\/)[^\s'"`<>)\]]+/gi;
const HTTP_URL = /\bhttps?:\/\/[^\s'"`<>)\]]+/gi;
const SECRET_PATH_PREFIX =
  /^(?:token|tokens|secret|secrets|key|keys|api[_-]?key|auth|pass(?:word|wd)?|cred(?:ential)?s?|sub(?:scribe|scription)?|link|client)$/i;
const SAFE_ROUTE_SEGMENT =
  /^(?:v\d+|api|client|subscribe|subscription|config|clash|sing-?box|meta|surge|shadowrocket|quantumult|v2ray|list|download|update|status|info)$/i;
const UUID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_SEGMENT = /^[0-9a-f]{16,}$/i;
const JWT_SEGMENT = /^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/;
const SAFE_FILE_EXT = /\.(?:dat|ya?ml|json|dae|txt|html?|css|js|svg|png|webp|gz|xz|zip|mmdb)$/i;
const MAX_TEXT = 300;
const MAX_ITEMS = 20;
const MAX_DEPTH = 4;

function isSuspiciousPathSegment(segment: string, previous: string): boolean {
  if (!segment) return false;
  if (SECRET_PATH_PREFIX.test(previous) && !SAFE_ROUTE_SEGMENT.test(segment)) return true;
  if (SECRET_KEY.test(segment) && /[=:]/.test(segment)) return true;
  if (UUID_SEGMENT.test(segment) || HEX_SEGMENT.test(segment) || JWT_SEGMENT.test(segment)) return true;
  if (segment.length >= 16 && !SAFE_FILE_EXT.test(segment)) {
    const hasLetter = /[a-zA-Z]/.test(segment);
    const hasDigit = /\d/.test(segment);
    if ((hasLetter && hasDigit) || (segment.length >= 24 && /^[A-Za-z0-9._~%+-]+$/.test(segment))) return true;
  }
  return false;
}

function scrubHttpUrl(raw: string): string {
  const match = /^(https?:\/\/)(?:[^\s/@]*@)?([^/\s?#]+)([^?#]*)(?:\?[^#]*)?(?:#.*)?$/i.exec(raw);
  if (!match) return raw;
  const [, scheme, host, path] = match;
  if (!path) return `${scheme}${host}`;
  const parts = path.split('/');
  const scrubbed = parts.map((segment, index) => (index > 0 && isSuspiciousPathSegment(segment, parts[index - 1]) ? '[redacted]' : segment));
  return `${scheme}${host}${scrubbed.join('/')}`;
}

// A string without credentials in a URL, proxy share link or bearer token, and without query/fragment secrets, cut to a readable length.
export function scrubText(text: string): string {
  const clean = text
    .replace(/(\bbearer\s+)[\w.~+/=-]+/gi, '$1[redacted]')
    .replace(PROXY_LINK, '$1[redacted]')
    .replace(HTTP_URL, scrubHttpUrl)
    .replace(/\b([a-z][a-z0-9+.-]*:\/\/)[^\s/@]*@/gi, '$1');
  return clean.length > MAX_TEXT ? clean.slice(0, MAX_TEXT) + '…' : clean;
}

// A value as the API returned it, with secrets and bodies replaced and the size bounded.
export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return scrubText(value);
  if (value === null || typeof value !== 'object') return value;
  if (depth >= MAX_DEPTH) return '[omitted]';
  if (Array.isArray(value)) return value.slice(0, MAX_ITEMS).map(item => redact(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value)
      .slice(0, MAX_ITEMS)
      .map(([key, item]) => [key, SECRET_KEY.test(key) ? '[redacted]' : BODY_KEY.test(key) ? '[omitted]' : redact(item, depth + 1)])
  );
}

export function diagnosticOf(error: unknown, now = new Date()): Diagnostic {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : null;
  const source = error instanceof ApiError || error instanceof LocalError ? error : cause instanceof ApiError || cause instanceof LocalError ? cause : error;
  const base = {time: now.toISOString(), request: null, headers: null, attempts: 1, status: null, code: null, details: null, requestId: null, operation: null};
  if (source instanceof ApiError)
    return {
      ...base,
      request: source.request,
      headers: source.headers,
      attempts: source.attempts,
      status: source.status,
      code: source.code || null,
      message: scrubText(source.message),
      details: redact(source.details),
      requestId: source.requestId
    };
  if (source instanceof LocalError)
    return {...base, code: source.code, message: scrubText(source.detail ?? source.key), details: redact(source.details), operation: source.operation};
  return {...base, message: scrubText(source instanceof Error ? source.message : String(source))};
}

// Records a failure and returns its entry, the newest last; the oldest beyond the limit goes.
export function recordDiagnostic(error: unknown): Diagnostic {
  const entry = diagnosticOf(error);
  ring = [...ring, entry].slice(-DIAGNOSTICS_LIMIT);
  listeners.forEach(listener => listener());
  return entry;
}

type DiagnosticsHeader = {doona: string; engine?: string; route: string};

// Plain text for a bug report: the versions and the page first, then one block per entry.
export function formatDiagnostics(entries: Diagnostic[], {doona, engine, route}: DiagnosticsHeader): string {
  const head = [`doona ${doona}`, engine && `engine ${engine}`, `page ${route}`].filter(Boolean).join('\n');
  const blocks = entries.map(({time, request, headers, attempts, status, code, message, details, requestId, operation}) =>
    [
      `[${time}]${request ? ` ${request.method} ${request.path}` : ''}`,
      status !== null && `status: ${status}`,
      code && `code: ${code}`,
      `message: ${message}`,
      attempts > 1 && `attempts: ${attempts}`,
      headers &&
        Object.keys(headers).length > 0 &&
        `headers: ${Object.entries(headers)
          .map(([name, value]) => `${name}: ${value}`)
          .join(', ')}`,
      requestId && `request_id: ${requestId}`,
      operation && `operation: ${operation.id} ${operation.kind} ${operation.status}`,
      details !== null && `details: ${JSON.stringify(details)}`
    ]
      .filter(Boolean)
      .join('\n')
  );
  return [head, ...blocks].join('\n\n');
}
