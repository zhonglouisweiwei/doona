import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {createMockApi} from '../../mock';
import {ApiError} from '../api/error';
import type {LogOptions, LogRecord} from '../api/model';
import {createLogStream} from './logs';
import {stubVisibleDocument} from './testHelpers';

const record = (id: string, message = id): LogRecord & {id: string} => ({
  id,
  ts: '2026-09-23T00:00:00Z',
  level: 'info',
  target: 'honk::dns',
  message,
  fields: null
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  stubVisibleDocument();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('resumes from the last received Last-Event-ID across page switches and retries', async () => {
  const api = createMockApi();
  const opened: LogOptions[] = [];
  let failNext: Error | null = null;
  api.subscribeLogs = vi.fn((options: LogOptions) => {
    opened.push(options);
    if (failNext) {
      const error = failNext;
      failNext = null;
      return Promise.reject(error);
    }
    return new Promise<void>(resolve => options.signal?.addEventListener('abort', () => resolve(), {once: true}));
  });
  const stream = createLogStream(api, {available: true, level: 'info', target: 'honk::dns'});
  const stop1 = stream.subscribe(() => {});
  expect(opened[0].lastEventId).toBeUndefined();
  opened[0].onRecord(record('log:1'));
  opened[0].onRecord(record('log:2'));
  await vi.advanceTimersByTimeAsync(250);
  // Navigating away unsubscribes while keeping the stream instance under hidden Activity.
  stop1();
  // Returning to Logs resumes from the last received cursor.
  const stop2 = stream.subscribe(() => {});
  expect(opened[1].lastEventId).toBe('log:2');
  opened[1].onRecord(record('log:3'));
  await vi.advanceTimersByTimeAsync(250);
  // A terminal failure followed by Retry keeps the cursor and resumes from log:3.
  failNext = new ApiError(503, 'temporarily_unavailable', 'busy');
  stream.retry();
  await vi.advanceTimersByTimeAsync(250);
  expect(opened[2].lastEventId).toBe('log:3');
  expect(stream.getSnapshot().error).toMatchObject({status: 503});
  stream.retry();
  expect(opened[3].lastEventId).toBe('log:3');
  expect(stream.getSnapshot().records.map(item => item.id)).toEqual(['log:3', 'log:2', 'log:1']);
  stop2();
});

it('marks a gap and resets the cursor when onCursorExpired fires or subscribeLogs returns 409', async () => {
  const api = createMockApi();
  const opened: LogOptions[] = [];
  let expire409 = false;
  api.subscribeLogs = vi.fn((options: LogOptions) => {
    opened.push(options);
    if (expire409 && options.lastEventId) {
      expire409 = false;
      return Promise.reject(new ApiError(409, 'event_cursor_expired', 'expired'));
    }
    return new Promise<void>(resolve => options.signal?.addEventListener('abort', () => resolve(), {once: true}));
  });
  const stream = createLogStream(api, {available: true, level: 'info'});
  const stop1 = stream.subscribe(() => {});
  const first = record('log:1');
  opened[0].onRecord(first);
  await vi.advanceTimersByTimeAsync(250);
  // Client-handled expiry via callback marks a gap and forgets the cursor.
  opened[0].onCursorExpired?.();
  await vi.advanceTimersByTimeAsync(250);
  expect(stream.getSnapshot().gaps.has(first)).toBe(true);
  stop1();
  const stop2 = stream.subscribe(() => {});
  expect(opened[1].lastEventId).toBeUndefined();
  const second = record('log:5');
  opened[1].onRecord(second);
  await vi.advanceTimersByTimeAsync(250);
  stop2();
  // Direct 409 event_cursor_expired rejection also marks a gap and reconnects without a cursor.
  expire409 = true;
  const stop3 = stream.subscribe(() => {});
  expect(opened[2].lastEventId).toBe('log:5');
  await vi.advanceTimersByTimeAsync(250);
  expect(opened[3].lastEventId).toBeUndefined();
  expect(stream.getSnapshot().gaps.has(second)).toBe(true);
  stop3();
});

it('resets the cursor on manual clear', async () => {
  const api = createMockApi();
  const opened: LogOptions[] = [];
  api.subscribeLogs = vi.fn((options: LogOptions) => {
    opened.push(options);
    return new Promise<void>(resolve => options.signal?.addEventListener('abort', () => resolve(), {once: true}));
  });
  const stream = createLogStream(api, {available: true, level: 'info'});
  const stop1 = stream.subscribe(() => {});
  opened[0].onRecord(record('log:1'));
  await vi.advanceTimersByTimeAsync(250);
  stream.clear();
  stop1();
  const stop2 = stream.subscribe(() => {});
  expect(opened[1].lastEventId).toBeUndefined();
  stop2();
});

it('retains the ready cursor across page switches when zero records matched before leaving', async () => {
  const api = createMockApi();
  const opened: LogOptions[] = [];
  api.subscribeLogs = vi.fn((options: LogOptions) => {
    opened.push(options);
    return new Promise<void>(resolve => options.signal?.addEventListener('abort', () => resolve(), {once: true}));
  });
  const stream = createLogStream(api, {available: true, level: 'error', target: 'honk::rare'});
  const stop1 = stream.subscribe(() => {});
  expect(opened[0].lastEventId).toBeUndefined();
  // Stream opens with a ready cursor, but zero records match the strict filter before the user leaves the page.
  opened[0].onReady?.('ready:100');
  await vi.advanceTimersByTimeAsync(250);
  stop1();
  // Returning to Logs resumes from the ready cursor so records produced while away are replayed.
  const stop2 = stream.subscribe(() => {});
  expect(opened[1].lastEventId).toBe('ready:100');
  opened[1].onRecord(record('log:101', 'Missed while away'));
  await vi.advanceTimersByTimeAsync(250);
  expect(stream.getSnapshot().records.map(item => item.id)).toEqual(['log:101']);
  stop2();
});
