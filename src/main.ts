import { ComponentRegistry } from 'mailspring-exports';
import SignInCodeChip from './components/code-chip';
import SignInCodeHeader from './components/message-header-code';
import { patchNotifications, unpatchNotifications } from './notifications';
import { cancelPendingClear } from './clipboard';
import { clearCache } from './cache';

export function activate() {
  ComponentRegistry.register(SignInCodeChip, { role: 'Thread:MailLabel' });
  ComponentRegistry.register(SignInCodeHeader, { role: 'MessageHeaderStatus' });
  // Notifications are sent from the main window only.
  if (AppEnv.isMainWindow()) patchNotifications();
}

export function deactivate() {
  ComponentRegistry.unregister(SignInCodeChip);
  ComponentRegistry.unregister(SignInCodeHeader);
  unpatchNotifications();
  cancelPendingClear();
  clearCache();
}
