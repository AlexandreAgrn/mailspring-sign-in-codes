"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SignInCodeChip;
const mailspring_exports_1 = require("mailspring-exports");
const cache_1 = require("../cache");
const settings_1 = require("../settings");
const use_copy_1 = require("./use-copy");
const { useEffect, useState } = mailspring_exports_1.React;
const MAX_TIMEOUT = 2 ** 31 - 1;
function latestMessage(thread) {
    const messages = (thread && thread.__messages) || [];
    let latest = null;
    for (const m of messages) {
        if (!m || m.draft)
            continue;
        if (!latest || (m.date && latest.date && new Date(m.date) > new Date(latest.date)))
            latest = m;
    }
    return latest;
}
/**
 * Pill shown before the subject in the thread list (role "Thread:MailLabel").
 * That role is also rendered in the message view title, where `messages` is set:
 * the pill is skipped there because the message header has its own button.
 */
function SignInCodeChip({ thread, messages }) {
    const [, setTick] = useState(0);
    const inThreadList = !messages;
    const message = inThreadList ? latestMessage(thread) : null;
    const received = (message && message.date) || (thread && thread.lastMessageReceivedTimestamp);
    const expiresAt = received ? new Date(received).getTime() + (0, settings_1.setting)('maxAgeMinutes') * 60000 : 0;
    const fresh = inThreadList && !!thread && expiresAt > Date.now();
    const snippet = (message && message.snippet) || (thread && thread.snippet) || '';
    const match = fresh
        ? (0, cache_1.detectCached)(`chip:${message ? message.id : thread.id}:${thread.subject || ''}:${snippet}`, () => ({
            subject: thread.subject,
            text: snippet,
        }))
        : null;
    const matchedCode = match ? match.code : null;
    const [copyState, onClick] = (0, use_copy_1.useCopy)(matchedCode);
    // Re-render when the pill expires, so it disappears without waiting for another update.
    useEffect(() => {
        if (!matchedCode)
            return undefined;
        const delay = expiresAt - Date.now();
        if (delay <= 0)
            return undefined;
        const id = setTimeout(() => setTick((x) => x + 1), Math.min(delay + 500, MAX_TIMEOUT));
        return () => clearTimeout(id);
    }, [matchedCode, expiresAt]);
    if (!matchedCode)
        return null;
    const stop = (e) => e.stopPropagation();
    const label = copyState === 'copied' ? `✓ ${(0, settings_1.t)('copied')}` : copyState === 'failed' ? (0, settings_1.t)('failed') : matchedCode;
    return (mailspring_exports_1.React.createElement("span", { className: `sign-in-code-chip is-${copyState}`, title: (0, settings_1.t)('chipTitle'), role: "button", onClick: onClick, onMouseDown: stop, onMouseUp: stop, onDoubleClick: stop },
        mailspring_exports_1.React.createElement("span", { className: "sign-in-code-sizer", "aria-hidden": "true" }, matchedCode),
        mailspring_exports_1.React.createElement("span", { className: "sign-in-code-text" }, label)));
}
SignInCodeChip.displayName = 'SignInCodeChip';
