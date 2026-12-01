"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.copyCode = copyCode;
exports.cancelPendingClear = cancelPendingClear;
exports.resetClipboardCache = resetClipboardCache;
const path_1 = __importDefault(require("path"));
const settings_1 = require("./settings");
let cached;
// Plugins live outside Mailspring's app folder, so a plain require('@electron/remote')
// does not resolve from here. Resolve it from Mailspring's own resourcePath instead,
// which is how Mailspring itself writes to the clipboard.
function nativeClipboard() {
    if (cached !== undefined)
        return cached;
    cached = null;
    try {
        const resourcePath = AppEnv.getLoadSettings().resourcePath;
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { createRequire } = require('module');
        const appRequire = createRequire(path_1.default.join(resourcePath, 'package.json'));
        const remote = appRequire('@electron/remote');
        if (remote && remote.clipboard)
            cached = remote.clipboard;
    }
    catch (err) {
        console.warn('[sign-in-codes] @electron/remote is not reachable', err);
    }
    if (!cached) {
        try {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            const electron = require('electron');
            if (electron.clipboard && typeof electron.clipboard.writeText === 'function') {
                cached = electron.clipboard;
            }
        }
        catch (err) {
            // fall through
        }
    }
    return cached;
}
function execCommandCopy(text) {
    if (typeof document === 'undefined')
        return false;
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    document.body.appendChild(el);
    el.select();
    let ok = false;
    try {
        ok = document.execCommand('copy');
    }
    catch (err) {
        ok = false;
    }
    document.body.removeChild(el);
    return ok;
}
let clearTimer = null;
function scheduleClear(clipboard, code) {
    if (clearTimer)
        clearTimeout(clearTimer);
    clearTimer = null;
    const seconds = (0, settings_1.setting)('clearClipboardAfterSeconds');
    if (seconds <= 0)
        return;
    clearTimer = setTimeout(() => {
        clearTimer = null;
        try {
            if (clipboard.readText() === code)
                clipboard.clear();
        }
        catch (err) {
            // ignore
        }
    }, seconds * 1000);
}
/**
 * Copies the code and checks that the clipboard really holds it.
 * Empties the clipboard later if it still holds that code.
 */
async function copyCode(code) {
    const clipboard = nativeClipboard();
    if (clipboard) {
        try {
            clipboard.writeText(code);
            if (clipboard.readText() === code) {
                scheduleClear(clipboard, code);
                return true;
            }
        }
        catch (err) {
            console.warn('[sign-in-codes] native clipboard write failed', err);
        }
    }
    try {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            await navigator.clipboard.writeText(code);
            return true;
        }
    }
    catch (err) {
        console.warn('[sign-in-codes] navigator.clipboard write failed', err);
    }
    const ok = execCommandCopy(code);
    if (!ok)
        console.error('[sign-in-codes] could not copy the code to the clipboard');
    return ok;
}
function cancelPendingClear() {
    if (clearTimer)
        clearTimeout(clearTimer);
    clearTimer = null;
}
/** For tests. */
function resetClipboardCache() {
    cached = undefined;
}
