"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setting = setting;
exports.t = t;
const mailspring_exports_1 = require("mailspring-exports");
// Settings live in Mailspring's config.json under "sign-in-codes". No preferences UI yet.
const DEFAULTS = {
    // The pill in the thread list is shown for this long after the email arrives.
    maxAgeMinutes: 15,
    // The clipboard is emptied after this delay if it still holds the copied code. 0 disables.
    clearClipboardAfterSeconds: 90,
    // Adds a "Copy code" button to new-mail notifications.
    notificationAction: true,
};
function setting(key) {
    try {
        const value = AppEnv.config.get(`sign-in-codes.${key}`);
        if (value === undefined || value === null)
            return DEFAULTS[key];
        if (typeof value !== typeof DEFAULTS[key])
            return DEFAULTS[key];
        return value;
    }
    catch (err) {
        return DEFAULTS[key];
    }
}
const STRINGS = {
    en: {
        copyCode: 'Copy code %@',
        copied: 'Copied',
        failed: 'Copy failed',
        copiedTitle: 'Code %@ copied',
        chipTitle: 'Sign-in code. Click to copy.',
        header: 'Code',
        copy: 'Copy',
        expired: 'This code is probably expired.',
    },
    fr: {
        copyCode: 'Copier le code %@',
        copied: 'Copié',
        failed: 'Échec de la copie',
        copiedTitle: 'Code %@ copié',
        chipTitle: 'Code de connexion. Cliquez pour le copier.',
        header: 'Code',
        copy: 'Copier',
        expired: 'Ce code a probablement expiré.',
    },
    de: {
        copyCode: 'Code %@ kopieren',
        copied: 'Kopiert',
        failed: 'Kopieren fehlgeschlagen',
        copiedTitle: 'Code %@ kopiert',
        chipTitle: 'Anmeldecode. Zum Kopieren klicken.',
        header: 'Code',
        copy: 'Kopieren',
        expired: 'Dieser Code ist wahrscheinlich abgelaufen.',
    },
};
function language() {
    let locale = '';
    try {
        locale = (0, mailspring_exports_1.getCurrentLocale)() || '';
    }
    catch (err) {
        locale = '';
    }
    if (!locale && typeof navigator !== 'undefined')
        locale = navigator.language || '';
    const lang = locale.slice(0, 2).toLowerCase();
    return lang in STRINGS ? lang : 'en';
}
function t(key, sub) {
    const s = STRINGS[language()][key] || STRINGS.en[key];
    return sub === undefined ? s : s.replace('%@', sub);
}
