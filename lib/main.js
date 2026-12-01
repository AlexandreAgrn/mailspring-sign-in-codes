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
function activate() {
    mailspring_exports_1.ComponentRegistry.register(code_chip_1.default, { role: 'Thread:MailLabel' });
    mailspring_exports_1.ComponentRegistry.register(message_header_code_1.default, { role: 'MessageHeaderStatus' });
    // Notifications are sent from the main window only.
    if (AppEnv.isMainWindow())
        (0, notifications_1.patchNotifications)();
}
function deactivate() {
    mailspring_exports_1.ComponentRegistry.unregister(code_chip_1.default);
    mailspring_exports_1.ComponentRegistry.unregister(message_header_code_1.default);
    (0, notifications_1.unpatchNotifications)();
    (0, clipboard_1.cancelPendingClear)();
    (0, cache_1.clearCache)();
}
