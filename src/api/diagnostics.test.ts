import {beforeEach, expect, it} from 'vitest';
import {DIAGNOSTICS_LIMIT, diagnosticOf, diagnostics, formatDiagnostics, recordDiagnostic, redact, scrubText} from './diagnostics';
import {ApiError, LocalError} from './error';

beforeEach(() => diagnostics.clear());

it('keeps the newest entries up to the limit and tells its listeners', () => {
  let heard = 0;
  const stop = diagnostics.subscribe(() => heard++);
  for (let n = 0; n < DIAGNOSTICS_LIMIT + 5; n++) recordDiagnostic(new Error(`failure ${n}`));
  stop();
  const kept = diagnostics.snapshot();
  expect(kept).toHaveLength(DIAGNOSTICS_LIMIT);
  expect([kept[0].message, kept.at(-1)!.message]).toEqual(['failure 5', `failure ${DIAGNOSTICS_LIMIT + 4}`]);
  expect(heard).toBe(DIAGNOSTICS_LIMIT + 5);
});

it.each([
  ['a bearer token', 'denied for Bearer abc.def-1', 'denied for Bearer [redacted]'],
  ['URL credentials and query', 'GET https://user:pw@host/a/b?token=1&x=2 failed', 'GET https://host failed'],
  ['HTTP URL fragment', 'GET https://host/a/b#secret-frag failed', 'GET https://host failed'],
  ['HTTP URL query and fragment', 'GET https://host/a/b?token=1#frag failed', 'GET https://host failed'],
  ['bare HTTP URL fragment containing single quote', "GET https://host/p#a'secret failed", 'GET https://host failed'],
  ['bare HTTP URL fragment containing backtick', 'GET https://host/p#a`secret failed', 'GET https://host failed'],
  ['bare HTTP URL fragment containing closing parenthesis', 'GET https://host/a#foo)bar-secret failed', 'GET https://host failed'],
  ['bare HTTP URL fragment containing angle bracket', 'GET https://example.test/sub#part>synthetic_suffix failed', 'GET https://example.test failed'],
  ['angle-bracket wrapped HTTP URL preserving brackets', 'see <https://example.test/sub?token=secret#part> ok', 'see <https://example.test> ok'],
  [
    'angle-bracket wrapped HTTP URL containing inner > before closing >',
    'see <https://example.test/sub#part>synthetic_suffix> ok',
    'see <https://example.test> ok'
  ],
  ['bare HTTP URL inside braces with fragment containing quote and brace', "err {https://host/p#a'b}tail-secret}", 'err {https://host}'],
  ['single-quoted config.dae URL preserving outer quotes', "harbor: 'https://host/sub?token=xxx'", "harbor: 'https://host'"],
  ['double-quoted URL with inner single quote in fragment', 'url="https://host/sub?token=xxx#a\'secret"', 'url="https://host"'],
  ['backtick-quoted URL with inner quote and parens', "see `https://host/sub?token=xxx#a'b)` ok", 'see `https://host` ok'],
  ['parenthesized HTTP URL with fragment containing closing parenthesis', 'see (https://host/a#foo)bar-secret)', 'see (https://host)'],
  ['HTTP URL with balanced parentheses in path and fragment', 'GET https://host/a(1)/b#tok(secret) failed', 'GET https://host failed'],
  ['IPv6 URL fragment redacted to origin only', 'GET http://[::1]:9527/ui#token=secret failed', 'GET http://[::1]:9527 failed'],
  [
    'IPv6 URL with userinfo, short path token and fragment',
    'GET http://user:pw@[::1]:9527/s/abc123xyz?k=1#token=secret failed',
    'GET http://[::1]:9527 failed'
  ],
  ['short subscription path token', 'GET https://sub.example.net/s/abc123xyz failed', 'GET https://sub.example.net failed'],
  ['sub path credential', 'GET https://sub.example.net/sub/v2ray failed', 'GET https://sub.example.net failed'],
  [
    'external domain /ui or /api/v1/config path credentials redacted to origin only',
    'GET https://sub.example.net/ui/my-secret-id and POST https://api.example.com/api/v1/config/my-secret?force=1#frag',
    'GET https://sub.example.net and POST https://api.example.com'
  ],
  ['HTTP URL path credentials after secret prefix', 'GET https://sub.example.net/sub/my-private-token/export failed', 'GET https://sub.example.net failed'],
  ['HTTP URL UUID path token', 'GET https://sub.example.net/files/550e8400-e29b-41d4-a716-446655440000 failed', 'GET https://sub.example.net failed'],
  [
    'HTTP URL JWT path segment',
    'GET https://sub.example.net/x/eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.signature123 failed',
    'GET https://sub.example.net failed'
  ],
  ['opaque vmess share link', 'invalid node vmess://eyJhZGQiOiIxLjIuMy40IiwiaWQiOiJzZWNyZXQifQ==#hk', 'invalid node vmess://[redacted]'],
  ['opaque ss share link', 'invalid node ss://YWVzLTI1Ni1nY206c2VjcmV0QGhvc3Q6ODM4OA==#node', 'invalid node ss://[redacted]'],
  ['single-quoted proxy share link', "node: 'vless://uuid@example.com:443?pbk=secret#hk'", "node: 'vless://[redacted]'"],
  ['bare proxy link with quote and closing paren in fragment', "invalid (trojan://pw@example.com:443#hk'a)tail-secret)", 'invalid (trojan://[redacted])'],
  ['bare proxy link containing angle bracket in fragment', 'failed vless://id@host:443#part>suffix', 'failed vless://[redacted]'],
  ['angle-bracket wrapped proxy link preserving brackets', 'node <vless://id@host:443?pbk=secret#part>', 'node <vless://[redacted]>'],
  [
    'angle-bracket wrapped proxy link containing inner > before closing >',
    'see <vless://id@example.test:443#part>synthetic_suffix> ok',
    'see <vless://[redacted]> ok'
  ],
  ['trojan link with password and query', 'failed trojan://secretpass@example.com:443?sni=a.example&pinSHA256=ABC#hk', 'failed trojan://[redacted]'],
  ['vless link with IPv6 host and reality key', 'failed vless://uuid-1@[2001:db8::1]:443?pbk=secretkey&sid=ab12#hk', 'failed vless://[redacted]'],
  ['hy2 and tuic links', 'nodes hy2://pw@a.example:443?obfs-password=op and tuic://id:pw@b.example:443', 'nodes hy2://[redacted] and tuic://[redacted]'],
  ['a long text', 'x'.repeat(400), 'x'.repeat(300) + '…'],
  ['plain text', 'upstream unreachable', 'upstream unreachable']
])('scrubs %s from text', (_name, text, expected) => {
  expect(scrubText(text)).toBe(expected);
});

it.each([
  [
    'secret-like keys',
    {secret: 'a', api_token: 'b', Password: 'c', nested: {Authorization: 'd'}},
    {secret: '[redacted]', api_token: '[redacted]', Password: '[redacted]', nested: {Authorization: '[redacted]'}}
  ],
  ['body keys', {content: 'config text', body: 'b', text: 't', stage: 'write'}, {content: '[omitted]', body: '[omitted]', text: '[omitted]', stage: 'write'}],
  ['strings in arrays', {urls: ['http://h/p?key=1']}, {urls: ['http://h']}],
  ['deep values', {a: {b: {c: {d: {e: 1}}}}}, {a: {b: {c: {d: '[omitted]'}}}}],
  ['scalars', {written: false, count: 3, none: null}, {written: false, count: 3, none: null}]
])('redacts %s', (_name, value, expected) => {
  expect(redact(value)).toEqual(expected);
});

it('records what an API failure carries, with its request and response headers', () => {
  const error = new ApiError(409, 'state_conflict', 'Changed meanwhile', 'req-1', {written: false, token: 'x'});
  error.request = {method: 'PUT', path: '/api/v1/config/main'};
  expect(diagnosticOf(error, new Date('2026-10-02T01:02:03Z'))).toEqual({
    time: '2026-10-02T01:02:03.000Z',
    request: {method: 'PUT', path: '/api/v1/config/main'},
    headers: null,
    attempts: 1,
    status: 409,
    code: 'state_conflict',
    message: 'Changed meanwhile',
    details: {written: false, token: '[redacted]'},
    requestId: 'req-1',
    operation: null
  });
});

it('records the operation of an unknown outcome and the cause of a wrapped failure', () => {
  const unknown = new LocalError('ui.operationUnknown');
  unknown.operation = {id: 'op-1', kind: 'reload', status: 'queued'};
  expect(diagnosticOf(unknown)).toMatchObject({status: null, message: 'ui.operationUnknown', operation: unknown.operation});
  const wrapped = new Error('partial', {cause: new ApiError(503, 'unavailable', 'Try later', 'req-2')});
  expect(diagnosticOf(wrapped)).toMatchObject({status: 503, code: 'unavailable', requestId: 'req-2'});
  expect(diagnosticOf('plain')).toMatchObject({status: null, message: 'plain'});
});

it('formats the versions and the page, then one block per entry without empty lines', () => {
  const error = new ApiError(502, 'upstream_unavailable', 'Upstream unreachable', 'req-3', {stage: 'write'});
  error.request = {method: 'POST', path: '/api/v1/geodata/update'};
  const unknown = new LocalError('ui.operationUnknown');
  unknown.operation = {id: 'op-9', kind: 'geodata_update', status: 'queued'};
  const entries = [diagnosticOf(error, new Date('2026-10-02T00:00:00Z')), diagnosticOf(unknown, new Date('2026-10-02T00:00:01Z'))];
  expect(formatDiagnostics(entries, {doona: '0.1.0', engine: 'honk 1.2.3', route: '/settings'})).toBe(
    [
      'doona 0.1.0',
      'engine honk 1.2.3',
      'page /settings',
      '',
      '[2026-10-02T00:00:00.000Z] POST /api/v1/geodata/update',
      'status: 502',
      'code: upstream_unavailable',
      'message: Upstream unreachable',
      'request_id: req-3',
      'details: {"stage":"write"}',
      '',
      '[2026-10-02T00:00:01.000Z]',
      'message: ui.operationUnknown',
      'operation: op-9 geodata_update queued'
    ].join('\n')
  );
  expect(formatDiagnostics([], {doona: '0.1.0', route: '/'})).toBe('doona 0.1.0\npage /');
});
