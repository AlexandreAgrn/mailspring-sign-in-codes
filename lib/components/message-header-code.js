"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SignInCodeHeader;
const mailspring_exports_1 = require("mailspring-exports");
const cache_1 = require("../cache");
const html_to_text_1 = require("../html-to-text");
const settings_1 = require("../settings");
const use_copy_1 = require("./use-copy");
/** Copy button in the header of an opened message (role "MessageHeaderStatus"). */
function SignInCodeHeader({ message }) {
    const usable = !!message && !message.draft;
    const body = (usable && message.body) || '';
    const match = usable
        ? (0, cache_1.detectCached)(`header:${message.id}:${body.length}:${message.snippet || ''}`, () => ({
            subject: message.subject,
            text: body ? (message.plaintext ? body : (0, html_to_text_1.htmlToText)(body)) : message.snippet,
        }))
        : null;
    const code = match ? match.code : null;
    const [copyState, onClick] = (0, use_copy_1.useCopy)(code);
    if (!code)
        return null;
    const date = message.date ? new Date(message.date).getTime() : 0;
    const expired = !!date && Date.now() - date > (0, settings_1.setting)('maxAgeMinutes') * 60000;
    const action = copyState === 'copied' ? `✓ ${(0, settings_1.t)('copied')}` : copyState === 'failed' ? (0, settings_1.t)('failed') : (0, settings_1.t)('copy');
    return (mailspring_exports_1.React.createElement("div", { className: `sign-in-code-header is-${copyState}${expired ? ' expired' : ''}`, title: expired ? (0, settings_1.t)('expired') : (0, settings_1.t)('chipTitle'), role: "button", onClick: onClick },
        mailspring_exports_1.React.createElement("span", { className: "sign-in-code-label" }, (0, settings_1.t)('header')),
        mailspring_exports_1.React.createElement("span", { className: "sign-in-code-value" }, code),
        mailspring_exports_1.React.createElement("span", { className: "sign-in-code-action" }, action)));
}
SignInCodeHeader.displayName = 'SignInCodeHeader';
