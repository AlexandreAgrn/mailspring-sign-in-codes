"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const mailspring_exports_1 = require("mailspring-exports");
const code_chip_1 = __importDefault(require("./components/code-chip"));
const message_header_code_1 = __importDefault(require("./components/message-header-code"));
const notifications_1 = require("./notifications");
const clipboard_1 = require("./clipboard");
const cache_1 = require("./cache");
const settings_1 = require("./settings");
const PREFS_TAB_ID = 'SignInCodes';
let prefsTabRegistered = false;
function activate() {
    mailspring_exports_1.ComponentRegistry.register(code_chip_1.default, { role: 'Thread:MailLabel' });
    mailspring_exports_1.ComponentRegistry.register(message_header_code_1.default, { role: 'MessageHeaderStatus' });
    if (mailspring_exports_1.PreferencesUIStore && mailspring_exports_1.PreferencesUIStore.TabItem) {
        mailspring_exports_1.PreferencesUIStore.registerPreferencesTab(new mailspring_exports_1.PreferencesUIStore.TabItem({
            tabId: PREFS_TAB_ID,
            displayName: (0, settings_1.t)('prefsTab'),
            componentClassFn: () => require('./components/preferences').default,
            order: 7,
        }));
        prefsTabRegistered = true;
    }
    // Notifications are sent from the main window only.
    if (AppEnv.isMainWindow())
        (0, notifications_1.patchNotifications)();
}
function deactivate() {
    mailspring_exports_1.ComponentRegistry.unregister(code_chip_1.default);
    mailspring_exports_1.ComponentRegistry.unregister(message_header_code_1.default);
    if (prefsTabRegistered) {
        mailspring_exports_1.PreferencesUIStore.unregisterPreferencesTab(PREFS_TAB_ID);
        prefsTabRegistered = false;
    }
    (0, notifications_1.unpatchNotifications)();
    (0, clipboard_1.cancelPendingClear)();
    (0, cache_1.clearCache)();
}
