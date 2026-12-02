"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONFIG_ROOT = exports.DEFAULTS = void 0;
exports.setting = setting;
exports.setSetting = setSetting;
exports.t = t;
const mailspring_exports_1 = require("mailspring-exports");
// Settings live in Mailspring's config.json under "sign-in-codes", and are edited in
// Preferences > Sign-in Codes.
exports.DEFAULTS = {
    // The pill in the thread list is shown for this long after the email arrives.
    maxAgeMinutes: 15,
    // The clipboard is emptied after this delay if it still holds the copied code. 0 disables.
    clearClipboardAfterSeconds: 90,
    // Adds a "Copy code" button to new-mail notifications.
    notificationAction: true,
    // Adds a "Copy and archive" button (notification and message header). Off by default.
    copyAndArchive: false,
};
exports.CONFIG_ROOT = 'sign-in-codes';
function setting(key) {
    try {
        const value = AppEnv.config.get(`${exports.CONFIG_ROOT}.${key}`);
        if (value === undefined || value === null)
            return exports.DEFAULTS[key];
        if (typeof value !== typeof exports.DEFAULTS[key])
            return exports.DEFAULTS[key];
        return value;
    }
    catch (err) {
        return exports.DEFAULTS[key];
    }
}
function setSetting(key, value) {
    AppEnv.config.set(`${exports.CONFIG_ROOT}.${key}`, value);
}
const STRINGS = {
    en: {
        copyCode: 'Copy code %@',
        copyAndArchive: 'Copy and archive',
        copied: 'Copied',
        failed: 'Copy failed',
        copiedTitle: 'Code %@ copied',
        copiedArchivedTitle: 'Code %@ copied, email archived',
        chipTitle: 'Sign-in code. Click to copy.',
        header: 'Code',
        copy: 'Copy',
        expired: 'This code is probably expired.',
        prefsTab: 'Sign-in Codes',
        prefsThreadList: 'Thread list',
        prefsMaxAge: 'Show the code before the subject for',
        prefsMaxAgeHint: 'Counted from the time the email arrives.',
        prefsNotifications: 'Notifications and message header',
        prefsNotificationAction: 'Copy button on notifications',
        prefsCopyAndArchive: 'Copy and archive button',
        prefsCopyAndArchiveHint: 'Copies the code, marks the email as read and archives it. Added to notifications and to the message header.',
        prefsClipboard: 'Clipboard',
        prefsClear: 'Empty the clipboard after',
        prefsClearHint: 'Only if it still holds the copied code.',
        prefsPrivacy: 'Detection runs on this computer. Codes are kept in memory only.',
        never: 'Never',
        minutes: '%@ min',
        seconds: '%@ s',
    },
    fr: {
        copyCode: 'Copier le code %@',
        copyAndArchive: 'Copier et archiver',
        copied: 'Copié',
        failed: 'Échec de la copie',
        copiedTitle: 'Code %@ copié',
        copiedArchivedTitle: 'Code %@ copié, mail archivé',
        chipTitle: 'Code de connexion. Cliquez pour le copier.',
        header: 'Code',
        copy: 'Copier',
        expired: 'Ce code a probablement expiré.',
        prefsTab: 'Codes de connexion',
        prefsThreadList: 'Liste des messages',
        prefsMaxAge: 'Afficher le code devant le sujet pendant',
        prefsMaxAgeHint: "À partir de l'arrivée du mail.",
        prefsNotifications: 'Notifications et en-tête du message',
        prefsNotificationAction: 'Bouton Copier sur les notifications',
        prefsCopyAndArchive: 'Bouton Copier et archiver',
        prefsCopyAndArchiveHint: "Copie le code, marque le mail comme lu et l'archive. Ajouté aux notifications et à l'en-tête du message.",
        prefsClipboard: 'Presse-papiers',
        prefsClear: 'Vider le presse-papiers après',
        prefsClearHint: 'Seulement s’il contient encore le code copié.',
        prefsPrivacy: 'La détection se fait sur cet ordinateur. Les codes restent en mémoire uniquement.',
        never: 'Jamais',
        minutes: '%@ min',
        seconds: '%@ s',
    },
    de: {
        copyCode: 'Code %@ kopieren',
        copyAndArchive: 'Kopieren und archivieren',
        copied: 'Kopiert',
        failed: 'Kopieren fehlgeschlagen',
        copiedTitle: 'Code %@ kopiert',
        copiedArchivedTitle: 'Code %@ kopiert, E-Mail archiviert',
        chipTitle: 'Anmeldecode. Zum Kopieren klicken.',
        header: 'Code',
        copy: 'Kopieren',
        expired: 'Dieser Code ist wahrscheinlich abgelaufen.',
        prefsTab: 'Anmeldecodes',
        prefsThreadList: 'Nachrichtenliste',
        prefsMaxAge: 'Code vor dem Betreff anzeigen für',
        prefsMaxAgeHint: 'Ab dem Eingang der E-Mail.',
        prefsNotifications: 'Mitteilungen und Nachrichtenkopf',
        prefsNotificationAction: 'Kopieren-Taste in Mitteilungen',
        prefsCopyAndArchive: 'Taste Kopieren und archivieren',
        prefsCopyAndArchiveHint: 'Kopiert den Code, markiert die E-Mail als gelesen und archiviert sie. In Mitteilungen und im Nachrichtenkopf.',
        prefsClipboard: 'Zwischenablage',
        prefsClear: 'Zwischenablage leeren nach',
        prefsClearHint: 'Nur wenn sie noch den kopierten Code enthält.',
        prefsPrivacy: 'Die Erkennung läuft auf diesem Computer. Codes bleiben nur im Arbeitsspeicher.',
        never: 'Nie',
        minutes: '%@ Min.',
        seconds: '%@ s',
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
