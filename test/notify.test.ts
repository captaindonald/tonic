import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Notification } from 'electron';
import dbus, { type MessageBus } from '@holusion/dbus-next';

interface DbusMessage {
  member?: string;
  body?: unknown[];
}

type BusListener = (msg: DbusMessage) => void;

// @holusion/dbus-next loads fine off a bus - only sessionBus() opens a socket -
// so the real one is loaded and that single entry point is stubbed. Every case
// here runs against this stub; no live bus.
const busStub = {
  on: vi.fn<(event: string, listener: BusListener) => void>(),
  call: vi.fn<(msg: DbusMessage) => Promise<DbusMessage | null>>(),
};

/** The answer the stubbed bus gives to the NameHasOwner probe. */
let probeOwner = false;

/** The 'failed' listeners src/notify.ts attached to the notifications it built. */
const failedListeners: Array<(event: unknown, error: string) => void> = [];

interface FakeNotification {
  on: (event: string, listener: (event: unknown, error: string) => void) => FakeNotification;
}

// src/notify.ts calls `new Notification(...)`, and Vitest constructs the
// implementation it is given with the mock as the prototype source. So the
// stand-in is a plain function assigning its own `on`, not an arrow function
// (not constructible) and not a class (its prototype methods are lost).
function buildFakeNotification(this: FakeNotification): void {
  this.on = (event, listener) => {
    if (event === 'failed') failedListeners.push(listener);
    return this;
  };
}

interface Loaded {
  notify: typeof import('../src/notify');
  NotificationMock: ReturnType<typeof vi.mocked<typeof Notification>>;
}

/**
 * The gate is module-level state in src/notify.ts, so every case resets the
 * registry and re-imports. Without the reset the previous case's latch leaks
 * into the next one.
 */
async function loadNotify(): Promise<Loaded> {
  vi.resetModules();
  failedListeners.length = 0;

  const electron = await import('electron');
  const NotificationMock = vi.mocked(electron.Notification);
  NotificationMock.mockReset();
  NotificationMock.mockImplementation(
    buildFakeNotification as unknown as (...args: ConstructorParameters<typeof Notification>) => Notification,
  );

  const notify = await import('../src/notify');
  return { notify, NotificationMock };
}

/** Runs after the probe's already-resolved promises have settled. */
function flush(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

/** The listener src/notificationDaemon.ts attached for NameOwnerChanged. */
function messageListener(): BusListener {
  const registration = busStub.on.mock.calls.find(([event]) => event === 'message');
  if (!registration) throw new Error('no message listener registered');
  return registration[1];
}

/** Delivers a NameOwnerChanged signal for the notifications name. */
function announceOwner(newOwner: string): void {
  messageListener()({
    member: 'NameOwnerChanged',
    body: ['org.freedesktop.Notifications', '', newOwner],
  });
}

const OPTIONS = { title: 'Blue Monday', body: 'New Order' };

beforeEach(() => {
  vi.clearAllMocks();
  probeOwner = false;
  busStub.call.mockImplementation((msg) =>
    Promise.resolve(msg.member === 'NameHasOwner' ? { body: [probeOwner] } : null));
  vi.spyOn(dbus, 'sessionBus').mockReturnValue(busStub as unknown as MessageBus);
});

describe('notification gate', () => {
  it('starts closed before the probe replies', async () => {
    const { notify } = await loadNotify();

    expect(notify.notificationsAvailable()).toBe(false);
  });

  it('suppresses notifications when the probe reports no owner', async () => {
    const { notify, NotificationMock } = await loadNotify();
    probeOwner = false;

    notify.initNotificationProbe();
    await flush();

    expect(notify.createNotification(OPTIONS)).toBeNull();
    expect(NotificationMock).not.toHaveBeenCalled();
  });

  it('allows notifications when the probe reports an owner', async () => {
    const { notify, NotificationMock } = await loadNotify();
    probeOwner = true;

    notify.initNotificationProbe();
    await flush();

    expect(notify.createNotification(OPTIONS)).not.toBeNull();
    expect(NotificationMock).toHaveBeenCalledTimes(1);
    expect(NotificationMock).toHaveBeenCalledWith(OPTIONS);
  });

  // AddMatch must go first, or an owner change can slip through between the
  // probe reply and the subscription taking effect.
  it('sends AddMatch before it probes the notifications name', async () => {
    const { notify } = await loadNotify();

    notify.initNotificationProbe();
    await flush();

    const members = busStub.call.mock.calls.map(([msg]) => msg.member);
    expect(members).toEqual(['AddMatch', 'NameHasOwner']);
    expect(busStub.call.mock.calls[1][0].body).toEqual(['org.freedesktop.Notifications']);
  });

  it('opens the gate when NameOwnerChanged reports a new owner', async () => {
    const { notify } = await loadNotify();
    probeOwner = false;

    notify.initNotificationProbe();
    await flush();
    expect(notify.createNotification(OPTIONS)).toBeNull();

    announceOwner(':1.42');

    expect(notify.createNotification(OPTIONS)).not.toBeNull();
  });

  it('closes the gate when NameOwnerChanged reports an empty new owner', async () => {
    const { notify } = await loadNotify();
    probeOwner = true;

    notify.initNotificationProbe();
    await flush();
    expect(notify.createNotification(OPTIONS)).not.toBeNull();

    announceOwner('');

    expect(notify.createNotification(OPTIONS)).toBeNull();
  });

  it('latches the gate closed when a notification fails', async () => {
    const { notify } = await loadNotify();
    probeOwner = true;

    notify.initNotificationProbe();
    await flush();
    expect(notify.createNotification(OPTIONS)).not.toBeNull();

    failedListeners[0](null, 'no daemon');

    expect(notify.notificationsAvailable()).toBe(false);
    expect(notify.createNotification(OPTIONS)).toBeNull();
  });

  it('clears the latch when a daemon appears', async () => {
    const { notify } = await loadNotify();
    probeOwner = true;

    notify.initNotificationProbe();
    await flush();
    notify.createNotification(OPTIONS);
    failedListeners[0](null, 'no daemon');
    expect(notify.createNotification(OPTIONS)).toBeNull();

    announceOwner(':1.42');

    expect(notify.createNotification(OPTIONS)).not.toBeNull();
  });

  it('leaves the gate closed when the session bus cannot be opened', async () => {
    const { notify } = await loadNotify();
    vi.mocked(dbus.sessionBus).mockImplementation(() => {
      throw new Error('no session bus');
    });

    expect(() => notify.initNotificationProbe()).not.toThrow();
    await flush();

    expect(notify.createNotification(OPTIONS)).toBeNull();
  });
});
