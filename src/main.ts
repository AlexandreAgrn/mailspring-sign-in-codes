import { ComponentRegistry, PreferencesUIStore } from 'mailspring-exports';
import SignInCodeChip from './components/code-chip';
import SignInCodeHeader from './components/message-header-code';
import { patchNotifications, unpatchNotifications } from './notifications';
import { cancelPendingClear } from './clipboard';
import { clearCache } from './cache';
import { t } from './settings';

const PREFS_TAB_ID = 'SignInCodes';
let prefsTabRegistered = false;

export function activate() {
  ComponentRegistry.register(SignInCodeChip, { role: 'Thread:MailLabel' });
  ComponentRegistry.register(SignInCodeHeader, { role: 'MessageHeaderStatus' });

  if (PreferencesUIStore && PreferencesUIStore.TabItem) {
    PreferencesUIStore.registerPreferencesTab(
      new PreferencesUIStore.TabItem({
        tabId: PREFS_TAB_ID,
        displayName: t('prefsTab'),
        componentClassFn: () => require('./components/preferences').default,
        order: 7,
      })
    );
    prefsTabRegistered = true;
  }

  // Notifications are sent from the main window only.
  if (AppEnv.isMainWindow()) patchNotifications();
}

export function deactivate() {
  ComponentRegistry.unregister(SignInCodeChip);
  ComponentRegistry.unregister(SignInCodeHeader);
  if (prefsTabRegistered) {
    PreferencesUIStore.unregisterPreferencesTab(PREFS_TAB_ID);
    prefsTabRegistered = false;
  }
  unpatchNotifications();
  cancelPendingClear();
  clearCache();
}
