"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withCopyAction = withCopyAction;
exports.patchNotifications = patchNotifications;
exports.unpatchNotifications = unpatchNotifications;
const mailspring_exports_1 = require("mailspring-exports");
const detector_1 = require("./detector");
const clipboard_1 = require("./clipboard");
const archive_1 = require("./archive");
const settings_1 = require("./settings");
// unread-notifications calls NativeNotifications.displayNotification() with the
// subject as subtitle and the snippet as body. Wrapping that call lets us add our
// buttons to the existing notification instead of showing a second one.
let original = null;
let wrapped = null;
// Short confirmation, since a notification button gives no feedback of its own.
async function confirm(notify, title) {
    if (!notify)
        return;
    try {
        const handle = await notify({
            title,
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
    // Mail notifications only. Mailspring 2 also sends calendar alerts and open-tracking
    // events through displayNotification: an event location like "door code 4821" is not
    // a sign-in code. Mail notifications carry the message and thread ids.
    if (!options || (!options.messageId && !options.threadId))
        return options;
    const match = (0, detector_1.detectCode)({ subject: options.subtitle, text: options.body });
    if (!match)
        return options;
    const code = match.code;
    const ours = [{ type: 'button', text: (0, settings_1.t)('copyCode', code) }];
    const withArchive = (0, settings_1.setting)('copyAndArchive') && !!options.threadId;
    if (withArchive)
        ours.push({ type: 'button', text: (0, settings_1.t)('copyAndArchive') });
    const previous = options.onActivate;
    return {
        ...options,
        // Nobody replies to a sign-in code email. Without the reply field, macOS shows
        // the first action as the notification's button (Alerts style) instead of "Reply".
        canReply: false,
        // First position: macOS shows the first action as the visible button.
        actions: [...ours, ...(options.actions || [])],
        onActivate: (event) => {
            if (event && event.activationType === 'action' && typeof event.actionIndex === 'number') {
                if (event.actionIndex === 0) {
                    (0, clipboard_1.copyCode)(code).then((ok) => confirm(notify, ok ? (0, settings_1.t)('copiedTitle', code) : (0, settings_1.t)('failed')));
                    return undefined;
                }
                if (withArchive && event.actionIndex === 1) {
                    (0, clipboard_1.copyCode)(code).then(async (ok) => {
                        if (!ok)
                            return confirm(notify, (0, settings_1.t)('failed'));
                        const archived = await (0, archive_1.archiveThread)(options.threadId);
                        return confirm(notify, archived ? (0, settings_1.t)('copiedArchivedTitle', code) : (0, settings_1.t)('copiedTitle', code));
                    });
                    return undefined;
                }
                const shifted = { ...event, actionIndex: event.actionIndex - ours.length };
                return previous ? previous(shifted) : undefined;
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
