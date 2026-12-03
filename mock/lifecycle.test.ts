import {afterEach, describe, expect, it, vi} from 'vitest';
import {createMockApi} from './index';
import type {ApiEvent, LogRecord} from '../src/api/model';
import {eventKinds} from '../src/api/selectors';

afterEach(() => vi.useRealTimers());

it('rejects unknown cursors before opening either stream', async () => {
  const api = createMockApi();
  const connected = vi.fn();
  const controller = new AbortController();
  const events = api.subscribeEvents({lastEventId: 'unknown', signal: controller.signal, onEvent: vi.fn(), onConnectionChange: connected});
  const logs = api.subscribeLogs({lastEventId: 'unknown', signal: controller.signal, onRecord: vi.fn(), onConnectionChange: connected});
  controller.abort();
  await expect(events).rejects.toMatchObject({status: 409, code: 'event_cursor_expired'});
  await expect(logs).rejects.toMatchObject({status: 409, code: 'event_cursor_expired'});
  expect(connected).not.toHaveBeenCalled();
});

it('binds event cursors to the producing instance and filters and expires evicted history', async () => {
  vi.useFakeTimers();
  const api = createMockApi();
  const events: ApiEvent[] = [];
  const controller = new AbortController();
  const stream = api.subscribeEvents({kinds: ['runtime.updated'], signal: controller.signal, onEvent: event => events.push(event)});
  const cursor = events.at(-1)!.id;
  await vi.advanceTimersByTimeAsync(5000);
  controller.abort();
  await stream;
  const resumed: ApiEvent[] = [];
  const replay = new AbortController();
  const resumedStream = api.subscribeEvents({kinds: ['runtime.updated'], lastEventId: cursor, signal: replay.signal, onEvent: event => resumed.push(event)});
  expect(resumed.map(event => event.event)).toEqual(['stream.ready', 'runtime.updated']);
  replay.abort();
  await resumedStream;
  await expect(api.subscribeEvents({kinds: ['generation.changed'], lastEventId: cursor, onEvent: vi.fn()})).rejects.toMatchObject({
    code: 'event_cursor_expired'
  });
  await expect(createMockApi().subscribeEvents({kinds: ['runtime.updated'], lastEventId: cursor, onEvent: vi.fn()})).rejects.toMatchObject({
    code: 'event_cursor_expired'
  });
  await vi.advanceTimersByTimeAsync(301000);
  await expect(api.subscribeEvents({kinds: ['runtime.updated'], lastEventId: cursor, onEvent: vi.fn()})).rejects.toMatchObject({code: 'event_cursor_expired'});
});

it('keeps an events cursor when the stream names every kind instead of none', async () => {
  const api = createMockApi();
  const events: ApiEvent[] = [];
  const controller = new AbortController();
  const stream = api.subscribeEvents({signal: controller.signal, onEvent: event => events.push(event)});
  controller.abort();
  await stream;
  const resumed = new AbortController();
  const resumedStream = api.subscribeEvents({kinds: eventKinds, lastEventId: events.at(-1)!.id, signal: resumed.signal, onEvent: vi.fn()});
  resumed.abort();
  await expect(resumedStream).resolves.toBeUndefined();
});

it('binds log cursors to filters and the retained buffer', async () => {
  const api = createMockApi();
  let cursor = '';
  const controller = new AbortController();
  const stream = api.subscribeLogs({level: 'info', signal: controller.signal, onReady: id => (cursor = id), onRecord: vi.fn()});
  controller.abort();
  await stream;
  expect(cursor).not.toBe('');
  await expect(api.subscribeLogs({level: 'error', lastEventId: cursor, onRecord: vi.fn()})).rejects.toMatchObject({code: 'event_cursor_expired'});
  await expect(api.subscribeLogs({level: 'info', target: 'honk::dns', lastEventId: cursor, onRecord: vi.fn()})).rejects.toMatchObject({
    code: 'event_cursor_expired'
  });
  await api.patchRuntimeSettings({log: {buffered_records: 64}});
  for (let i = 0; i < 65; i++) await api.patchRuntimeSettings({log: {level: 'info'}});
  await expect(api.subscribeLogs({level: 'info', lastEventId: cursor, onRecord: vi.fn()})).rejects.toMatchObject({code: 'event_cursor_expired'});
});

it.each(['succeeded', 'failed'] as const)('bounds finished %s operations without reusing IDs or evicting running jobs', async status => {
  vi.useFakeTimers();
  const {createLifecycle} = await import('./lifecycle');
  const {capabilities} = await import('./fixtures/capabilities');
  const api = createMockApi();
  const {createRecording} = await import('./recording');
  const settings = await api.runtimeSettings();
  const lifecycle = createLifecycle(
    capabilities.resources.logs,
    capabilities.resources.events,
    capabilities.resources.operations,
    await api.runtime(),
    () => settings.log,
    () => '40',
    createRecording(settings)
  );
  const enqueue = () =>
    lifecycle.enqueue('reload', () => {
      if (status === 'failed') throw new Error('reload failed');
      return {active_generation_id: '41', datapath_generation_id: '41'};
    });
  const completed = Array.from({length: 129}, enqueue);
  await vi.advanceTimersByTimeAsync(1000);
  await expect(lifecycle.api.operation(completed[0].operation_id)).rejects.toMatchObject({status: 404});
  await expect(lifecycle.api.operation(completed.at(-1)!.operation_id)).resolves.toMatchObject({status});
  const pending = Array.from({length: 129}, enqueue);
  expect(new Set([...completed, ...pending].map(op => op.operation_id)).size).toBe(258);
  await expect(lifecycle.api.operation(pending[0].operation_id)).resolves.toMatchObject({status: 'running'});
});

it('expires completed operations after their advertised retention', async () => {
  vi.useFakeTimers();
  const api = createMockApi();
  const accepted = await api.startSuspend();
  await vi.advanceTimersByTimeAsync(1000);
  await expect(api.operation(accepted.operation_id)).resolves.toMatchObject({status: 'succeeded'});
  await vi.advanceTimersByTimeAsync(300000);
  await expect(api.operation(accepted.operation_id)).rejects.toMatchObject({status: 404});
});

it("repeats the first stream's opening ready a second later, outside the replay history", async () => {
  vi.useFakeTimers();
  const api = createMockApi();
  const events: ApiEvent[] = [];
  const controller = new AbortController();
  const stream = api.subscribeEvents({kinds: ['runtime.updated'], signal: controller.signal, onEvent: event => events.push(event)});
  const readies = () => events.filter(event => event.event === 'stream.ready');
  const opened = events.length;
  const cursor = events.at(-1)!.id;
  await vi.advanceTimersByTimeAsync(999);
  expect(events).toHaveLength(opened);
  await vi.advanceTimersByTimeAsync(1);
  // The repeat keeps the opening ready's id, so feeds replace that row.
  expect(events[0].event).toBe('stream.ready');
  expect(events.slice(opened)).toEqual([expect.objectContaining({event: 'stream.ready', id: events[0].id})]);
  await vi.advanceTimersByTimeAsync(10000);
  expect(readies()).toHaveLength(2);
  controller.abort();
  await stream;
  const resumed: ApiEvent[] = [];
  const replay = new AbortController();
  const resumedStream = api.subscribeEvents({kinds: ['runtime.updated'], lastEventId: cursor, signal: replay.signal, onEvent: event => resumed.push(event)});
  await vi.advanceTimersByTimeAsync(2000);
  expect(resumed.map(event => event.event)).toEqual(['stream.ready', 'runtime.updated', 'runtime.updated']);
  replay.abort();
  await resumedStream;
});

const open = async <T>(start: (signal: AbortSignal, push: (record: T) => void) => Promise<void>) => {
  const records: T[] = [];
  const controller = new AbortController();
  const stream = start(controller.signal, record => records.push(record));
  controller.abort();
  await stream;
  return records;
};

describe.each([{}, {isolated: true}])('healthy seed (%o)', options => {
  it.each([{kinds: undefined}, {kinds: eventKinds.filter(kind => kind !== 'runtime.updated')}])(
    'opens Events with 200 records and resumes only the tail',
    async ({kinds}) => {
      const api = createMockApi(options);
      const subscribe = (lastEventId?: string) =>
        open<ApiEvent>((signal, onEvent) => api.subscribeEvents({kinds, lastEventId, signal, onEvent})).then(events =>
          events.filter(event => event.event !== 'stream.ready')
        );
      const history = await subscribe();
      expect(history).toHaveLength(200);
      expect(new Set(history.map(event => event.id)).size).toBe(200);
      expect(history.filter(event => event.event === 'runtime.updated')).toHaveLength(0);
      expect((await subscribe(history[149].id)).map(event => event.id)).toEqual(history.slice(150).map(event => event.id));
    }
  );

  it('cold-opens Logs at the current head without replaying history and resumes incrementally from ready or record cursors', async () => {
    const api = createMockApi(options);
    let readyCursor = '';
    const cold = await open<LogRecord & {id: string}>((signal, onRecord) =>
      api.subscribeLogs({level: 'info', signal, onReady: id => (readyCursor = id), onRecord})
    );
    expect(readyCursor).not.toBe('');
    expect(cold).toEqual([]);
    await api.patchRuntimeSettings({log: {level: 'info'}});
    // A second cursorless cold open does not replay logs emitted before it opened.
    const coldAgain = await open<LogRecord & {id: string}>((signal, onRecord) => api.subscribeLogs({level: 'info', signal, onRecord}));
    expect(coldAgain).toEqual([]);
    // Resuming from the ready cursor replays only the logs produced after that checkpoint.
    const resumed = await open<LogRecord & {id: string}>((signal, onRecord) => api.subscribeLogs({level: 'info', lastEventId: readyCursor, signal, onRecord}));
    expect(resumed).toHaveLength(1);
    expect(resumed[0].message).toContain('Runtime settings');
    // Resuming from the received record's cursor replays subsequent logs without duplicates.
    await api.patchRuntimeSettings({log: {level: 'info'}});
    const tail = await open<LogRecord & {id: string}>((signal, onRecord) => api.subscribeLogs({level: 'info', lastEventId: resumed[0].id, signal, onRecord}));
    expect(tail).toHaveLength(1);
    expect(tail[0].id).not.toBe(resumed[0].id);
    // An expired cursor with onCursorExpired reports the gap, emits a fresh ready cursor at head, and replays no lost history.
    const expired = vi.fn();
    let recoveredCursor = '';
    const afterExpiry = await open<LogRecord & {id: string}>((signal, onRecord) =>
      api.subscribeLogs({
        level: 'info',
        lastEventId: 'expired-cursor',
        signal,
        onReady: id => (recoveredCursor = id),
        onRecord,
        onCursorExpired: expired
      })
    );
    expect(expired).toHaveBeenCalledOnce();
    expect(recoveredCursor).not.toBe('');
    expect(afterExpiry).toEqual([]);
  });
});
