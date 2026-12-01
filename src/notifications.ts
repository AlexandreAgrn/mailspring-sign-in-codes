import { NativeNotifications } from 'mailspring-exports';
import { detectCode } from './detector';
import { copyCode } from './clipboard';
import { setting, t } from './settings';

// unread-notifications calls NativeNotifications.displayNotification() with the
// subject as subtitle and the snippet as body. Wrapping that call lets us add a
// "Copy code" button to the existing notification instead of showing a second one.

let original: ((options?: any) => any) | null = null;
let wrapped: ((options?: any) => any) | null = null;

type Notify = (options: any) => Promise<any> | any;

// Short confirmation, since a notification button gives no feedback of its own.
async function confirmCopy(notify: Notify | undefined, code: string, ok: boolean) {
  if (!notify) return;
  try {
    const handle = await notify({
      title: ok ? t('copiedTitle', code) : t('failed'),
      tag: 'sign-in-codes-copied',
      playSound: false,
      playDefaultSound: false,
    });
    if (handle && typeof handle.close === 'function') setTimeout(() => handle.close(), 4000);
  } catch (err) {
    // ignore
  }
}

export function withCopyAction(options: any = {}, notify?: Notify): any {
  if (!setting('notificationAction')) return options;
  const match = detectCode({ subject: options.subtitle, text: options.body });
  if (!match) return options;

  const previous = options.onActivate;
  return {
    ...options,
    // Nobody replies to a sign-in code email. Without the reply field, macOS shows
    // the first action as the notification's button (Alerts style) instead of "Reply".
    canReply: false,
    // First position: macOS shows the first action as the visible button.
    actions: [{ type: 'button', text: t('copyCode', match.code) }, ...(options.actions || [])],
    onActivate: (event: any) => {
      if (event && event.activationType === 'action' && typeof event.actionIndex === 'number') {
        if (event.actionIndex === 0) {
          copyCode(match.code).then((ok) => confirmCopy(notify, match.code, ok));
          return undefined;
        }
        return previous ? previous({ ...event, actionIndex: event.actionIndex - 1 }) : undefined;
      }
      return previous ? previous(event) : undefined;
    },
  };
}

export function patchNotifications() {
  if (wrapped || !NativeNotifications) return;
  original = NativeNotifications.displayNotification;
  if (typeof original !== 'function') {
    original = null;
    return;
  }
  const base = original;
  wrapped = function displayNotificationWithCode(options?: any) {
    let next = options;
    try {
      next = withCopyAction(options, (o: any) => base.call(NativeNotifications, o));
    } catch (err) {
      console.error('[sign-in-codes] could not add the copy action', err);
      next = options;
    }
    return base.call(NativeNotifications, next);
  };
  NativeNotifications.displayNotification = wrapped;
}

export function unpatchNotifications() {
  if (!wrapped) return;
  if (NativeNotifications.displayNotification === wrapped) {
    NativeNotifications.displayNotification = original;
  }
  wrapped = null;
  original = null;
}
