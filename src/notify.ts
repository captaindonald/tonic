import { Notification } from 'electron';
import log from 'electron-log/main';

import { initDaemonProbe } from './notificationDaemon';

const notifyLog = log.scope('notify');

// The only place in Sidra a Notification is constructed, because
// Notification.show() blocks the browser UI thread when nothing owns
// org.freedesktop.Notifications. Electron calls notify_notification_show()
// inline, libnotify builds its GDBusProxy without DO_NOT_AUTO_START, so GLib
// runs StartServiceByName in a nested main loop and waits the 25 second D-Bus
// activation timeout; Electron queries server capabilities three times before
// the show, so one notification freezes the window for about 100 seconds.
// createNotification() returns null while the gate is closed, and constructing
// a Notification anywhere else reopens the freeze.

// The gate starts closed and opens on the first probe reply: a notification
// raised before the reply lands has no verified answer, and guessing wrong
// costs a 100 second freeze.
let daemonAvailable = false;
let failureLatched = false;

/** True when a notification can be raised without risking the freeze above. */
export function notificationsAvailable(): boolean {
  return daemonAvailable && !failureLatched;
}

/**
 * Open the gate once a notification daemon is confirmed, and follow it for the
 * rest of the session. Called once from app.whenReady().
 */
export function initNotificationProbe(): void {
  initDaemonProbe((hasOwner: boolean) => {
    const wasAvailable = notificationsAvailable();
    daemonAvailable = hasOwner;
    if (hasOwner) {
      // A daemon appearing mid-session must clear a latch left by an earlier
      // failure, or notifications stay dead until a restart
      failureLatched = false;
    }
    if (notificationsAvailable() !== wasAvailable) {
      notifyLog.info(hasOwner
        ? 'notifications enabled'
        : 'notifications disabled: no notification daemon');
    }
  });
}

/**
 * Build a Notification, or return null when nothing can receive it. Callers
 * must handle the null rather than assume a notification exists.
 */
export function createNotification(
  options: Electron.NotificationConstructorOptions,
): Notification | null {
  if (!notificationsAvailable()) {
    notifyLog.debug('notification suppressed; no notification daemon:', options.title);
    return null;
  }

  const notification = new Notification(options);

  notification.on('failed', (_event, error) => {
    notifyLog.error('notification failed:', options.title, error);
    // NameOwnerChanged re-opens the gate when a daemon appears
    failureLatched = true;
  });

  return notification;
}
