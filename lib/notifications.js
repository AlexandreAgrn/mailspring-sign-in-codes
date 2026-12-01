"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withCopyAction = withCopyAction;
exports.patchNotifications = patchNotifications;
exports.unpatchNotifications = unpatchNotifications;
const mailspring_exports_1 = require("mailspring-exports");
const detector_1 = require("./detector");
const clipboard_1 = require("./clipboard");
const settings_1 = require("./settings");
// unread-notifications calls NativeNotifications.displayNotification() with the
// subject as subtitle and the snippet as body. Wrapping that call lets us add a
// "Copy code" button to the existing notification instead of showing a second one.
let original = null;
let wrapped = null;
// Short confirmation, since a notification button gives no feedback of its own.
async function confirmCopy(notify, code, ok) {
    if (!notify)
        return;
    try {
        const handle = await notify({
            title: ok ? (0, settings_1.t)('copiedTitle', code) : (0, settings_1.t)('failed'),
            tag: 'sign-in-codes-copied',
            playSound: false,
            playDefaultSound: false,
        });
        if (handle && typeof handle.close === 'function')
            setTimeout(() => handle.close(), 4000);
    }
    catch (err) {
        // ignore
    }
}
function withCopyAction(options = {}, notify) {
    if (!(0, settings_1.setting)('notificationAction'))
        return options;
    const match = (0, detector_1.detectCode)({ subject: options.subtitle, text: options.body });
    if (!match)
        return options;
    const previous = options.onActivate;
    return {
        ...options,
        // Nobody replies to a sign-in code email. Without the reply field, macOS shows
        // the first action as the notification's button (Alerts style) instead of "Reply".
        canReply: false,
        // First position: macOS shows the first action as the visible button.
        actions: [{ type: 'button', text: (0, settings_1.t)('copyCode', match.code) }, ...(options.actions || [])],
        onActivate: (event) => {
            if (event && event.activationType === 'action' && typeof event.actionIndex === 'number') {
                if (event.actionIndex === 0) {
                    (0, clipboard_1.copyCode)(match.code).then((ok) => confirmCopy(notify, match.code, ok));
                    return undefined;
                }
                return previous ? previous({ ...event, actionIndex: event.actionIndex - 1 }) : undefined;
            }
            return previous ? previous(event) : undefined;
        },
    };
}
function patchNotifications() {
    if (wrapped || !mailspring_exports_1.NativeNotifications)
        return;
    original = mailspring_exports_1.NativeNotifications.displayNotification;
    if (typeof original !== 'function') {
        original = null;
        return;
    }
    const base = original;
    wrapped = function displayNotificationWithCode(options) {
        let next = options;
        try {
            next = withCopyAction(options, (o) => base.call(mailspring_exports_1.NativeNotifications, o));
        }
        catch (err) {
            console.error('[sign-in-codes] could not add the copy action', err);
            next = options;
        }
        return base.call(mailspring_exports_1.NativeNotifications, next);
    };
    mailspring_exports_1.NativeNotifications.displayNotification = wrapped;
}
function unpatchNotifications() {
    if (!wrapped)
        return;
    if (mailspring_exports_1.NativeNotifications.displayNotification === wrapped) {
        mailspring_exports_1.NativeNotifications.displayNotification = original;
    }
    wrapped = null;
    original = null;
}
