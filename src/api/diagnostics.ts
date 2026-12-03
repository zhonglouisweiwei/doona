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
const PROXY_SCHEME = /\b((?:vmess|vless|ss|ssr|trojan|hysteria2?|hy2|tuic|anytls|juicity|socks(?:4a?|5h?)?|wireguard|wg):\/\/)/gi;
const HTTP_SCHEME = /\bhttps?:\/\//gi;
const CLOSE_DELIMITERS: Record<string, string> = {"'": "'", '"': '"', '`': '`', '<': '>'};
const MAX_TEXT = 300;
const MAX_ITEMS = 20;
const MAX_DEPTH = 4;

// Split trailing unmatched closing delimiters (`)` / `]` / `}`) or sentence-ending punctuation (`,` / `;` / `.`) from a
// bare URL so prose like `(https://host/a#tok)` keeps its outer `)`, while `https://host/a#foo)bar-secret` absorbs the entire fragment.
function splitBalancedSuffix(raw: string): [url: string, suffix: string] {
  let end = raw.length;
  while (end > 0) {
    const ch = raw[end - 1];
    if (ch === ')' || ch === ']' || ch === '}') {
      const open = ch === ')' ? '(' : ch === ']' ? '[' : '{';
      let balance = 0;
      for (let i = 0; i < end - 1; i++) {
        if (raw[i] === open) balance++;
        else if (raw[i] === ch) balance--;
      }
      if (balance <= 0) {
        end--;
        continue;
      }
    } else if (ch === ',' || ch === ';' || ch === '.') {
      end--;
      continue;
    }
    break;
  }
  return [raw.slice(0, end), raw.slice(end)];
}

// Scan URLs delimiter-aware:
// - First scan the full non-whitespace run starting at the URL scheme.
// - If immediately preceded by `'`, `"`, `` ` ``, or `<`, find the last matching closing delimiter (`'`, `"`, `` ` ``, or `>`)
//   within that non-whitespace run (keeping the closing delimiter outside), or absorb the whole run if unclosed.
// - If bare (not preceded by a wrapper delimiter), consume the full non-whitespace run and peel only unmatched trailing delimiters.
function replaceUrls(text: string, schemePattern: RegExp, redactUrl: (candidate: string, scheme: string) => string): string {
  const re = new RegExp(schemePattern.source, schemePattern.flags);
  let out = '';
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const start = match.index;
    if (start < cursor) continue;
    const scheme = match[0];
    const prev = start > 0 ? text[start - 1] : '';
    const closeDelimiter = CLOSE_DELIMITERS[prev] ?? null;
    let tokenEnd = start + scheme.length;
    while (tokenEnd < text.length && !/\s/.test(text[tokenEnd])) tokenEnd++;
    let end = tokenEnd;
    if (closeDelimiter) {
      const token = text.slice(start, tokenEnd);
      const closeIndex = token.lastIndexOf(closeDelimiter);
      if (closeIndex !== -1) end = start + closeIndex;
    }
    const raw = text.slice(start, end);
    const [candidate, suffix] = closeDelimiter ? [raw, ''] : splitBalancedSuffix(raw);
    out += text.slice(cursor, start) + redactUrl(candidate, scheme) + suffix;
    cursor = end;
    re.lastIndex = end;
  }
  return out + text.slice(cursor);
}

// Uniformly redact every HTTP/HTTPS URL down to `url.origin` only (never whitelisting subpaths on arbitrary origins).
function scrubHttpUrl(candidate: string): string {
  try {
    return new URL(candidate).origin;
  } catch {
    const match = /^(https?:\/\/)(?:[^\s/@]*@)?(\[[0-9a-f:.]+\]|[^/\s?#]+)(:\d+)?/i.exec(candidate);
    return match ? `${match[1]}${match[2]}${match[3] ?? ''}` : '[redacted]';
  }
}

// A string without credentials in a URL, proxy share link or bearer token, and without path/query/fragment secrets, cut to a readable length.
export function scrubText(text: string): string {
  let clean = text.replace(/(\bbearer\s+)[\w.~+/=-]+/gi, '$1[redacted]');
  clean = replaceUrls(clean, PROXY_SCHEME, (_candidate, scheme) => `${scheme}[redacted]`);
  clean = replaceUrls(clean, HTTP_SCHEME, scrubHttpUrl);
  clean = clean.replace(/\b([a-z][a-z0-9+.-]*:\/\/)[^\s/@]*@/gi, '$1');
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
