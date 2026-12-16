// Smoke tests for the Mailspring-facing modules, with mailspring-exports, electron
// and AppEnv replaced by small fakes.
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('module');
const React = require('react');
const ReactDOMServer = require('react-dom/server');

const registered = [];
const clipboardState = { text: '' };
const fakeNotifications = {
  calls: [],
  displayNotification(options) {
    this.calls.push(options);
    return Promise.resolve({ id: 'n1', close() {} });
  },
};

const prefsTabs = [];
const queuedTasks = [];
const threads = { t1: { id: 't1', accountId: 'a1' } };

const fakes = {
  'mailspring-exports': {
    React,
    getCurrentLocale: () => 'fr',
    NativeNotifications: fakeNotifications,
    PreferencesUIStore: {
      TabItem: class {
        constructor(opts) {
          Object.assign(this, opts);
        }
      },
      registerPreferencesTab: (tab) => prefsTabs.push(tab),
      unregisterPreferencesTab: (id) => {
        const i = prefsTabs.findIndex((x) => x.tabId === id);
        if (i >= 0) prefsTabs.splice(i, 1);
      },
    },
    Thread: class {},
    DatabaseStore: { find: async (klass, id) => threads[id] || null },
    TaskFactory: {
      taskForSettingUnread: ({ threads, unread }) => ({ type: 'unread', ids: threads.map((x) => x.id), unread }),
      tasksForArchiving: ({ threads }) => [{ type: 'archive', ids: threads.map((x) => x.id) }],
    },
    Actions: { queueTasks: (tasks) => queuedTasks.push(...tasks) },
    ComponentRegistry: {
      register: (c, opts) => registered.push([c, opts]),
      unregister: (c) => {
        const i = registered.findIndex(([x]) => x === c);
        if (i >= 0) registered.splice(i, 1);
      },
    },
  },
  // Mailspring writes to the clipboard through @electron/remote; Electron 44 no longer
  // exposes `clipboard` from require('electron') in the renderer.
  '@electron/remote': {
    clipboard: {
      writeText: (t) => (clipboardState.text = t),
      readText: () => clipboardState.text,
      clear: () => (clipboardState.text = ''),
    },
  },
  electron: {},
  // Empty kit: the preferences tab must fall back to plain markup.
  'mailspring-component-kit': {},
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request in fakes) return fakes[request];
  return originalLoad.call(this, request, parent, isMain);
};

global.AppEnv = {
  isMainWindow: () => true,
  getLoadSettings: () => ({ resourcePath: __dirname }),
  config: {
    values: { 'sign-in-codes.clearClipboardAfterSeconds': 0 },
    get(key) {
      return this.values[key];
    },
    set(key, value) {
      this.values[key] = value;
    },
    onDidChange: () => ({ dispose() {} }),
  },
};

const main = require('../lib/main');
const SignInCodeChip = require('../lib/components/code-chip').default;
const SignInCodeHeader = require('../lib/components/message-header-code').default;

test('activate registers both components and wraps notifications; deactivate undoes it', () => {
  const before = fakeNotifications.displayNotification;
  main.activate();
  assert.deepEqual(
    registered.map(([, o]) => o.role),
    ['Thread:MailLabel', 'MessageHeaderStatus']
  );
  assert.notEqual(fakeNotifications.displayNotification, before);
  assert.deepEqual(prefsTabs.map((x) => [x.tabId, x.displayName]), [['SignInCodes', 'Codes de connexion']]);
  main.deactivate();
  assert.equal(registered.length, 0);
  assert.equal(prefsTabs.length, 0);
  assert.equal(fakeNotifications.displayNotification, before);
});

test('notification with a code gets a Copy button first, other actions keep their index', async () => {
  main.activate();
  const received = [];
  await fakeNotifications.displayNotification({
    title: 'Doctolib',
    threadId: 't0',
    messageId: 'm0',
    subtitle: 'Votre code de vérification Doctolib',
    body: 'Saisissez le code suivant pour vous connecter à votre compte Doctolib 957212',
    canReply: true,
    actions: [
      { type: 'button', text: 'Mark as Read' },
      { type: 'button', text: 'Archive' },
    ],
    onActivate: (e) => received.push(e),
  });
  const sent = fakeNotifications.calls.pop();
  assert.deepEqual(
    sent.actions.map((a) => a.text),
    ['Copier le code 957212', 'Mark as Read', 'Archive']
  );

  assert.equal(sent.canReply, false);
  sent.onActivate({ activationType: 'action', actionIndex: 0 });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(clipboardState.text, '957212');
  assert.equal(received.length, 0);
  const confirmation = fakeNotifications.calls.pop();
  assert.equal(confirmation.title, 'Code 957212 copié');
  assert.equal(confirmation.actions, undefined);

  sent.onActivate({ activationType: 'action', actionIndex: 2 });
  sent.onActivate({ activationType: 'clicked', response: null });
  assert.deepEqual(received, [
    { activationType: 'action', actionIndex: 1 },
    { activationType: 'clicked', response: null },
  ]);
  main.deactivate();
});

test('notification without a code is passed through untouched', async () => {
  main.activate();
  const options = { title: 'Bob', subtitle: 'Lunch?', body: 'Are you free at 12:30?', actions: [] };
  await fakeNotifications.displayNotification(options);
  assert.equal(fakeNotifications.calls.pop(), options);
  main.deactivate();
});

test('calendar alerts and other non-mail notifications are passed through untouched', async () => {
  main.activate();
  // Shape of a Mailspring 2 calendar alert: no thread or message id.
  const options = { title: 'Visite', subtitle: 'In 10 minutes', body: 'Code porte 4821, 2e étage', playDefaultSound: true };
  await fakeNotifications.displayNotification(options);
  assert.equal(fakeNotifications.calls.pop(), options);
  main.deactivate();
});

test('thread list pill: shown for a fresh code, hidden when old or in the message view', () => {
  const fresh = new Date(Date.now() - 2 * 60000);
  const old = new Date(Date.now() - 60 * 60000);
  const thread = (date) => ({
    id: 't1',
    subject: '749382 est votre code de vérification Substack',
    snippet: 'Voici votre code',
    lastMessageReceivedTimestamp: date,
    __messages: [{ id: 'm1', date, snippet: 'Voici votre code' }],
  });
  const html = ReactDOMServer.renderToString(React.createElement(SignInCodeChip, { thread: thread(fresh) }));
  assert.match(html, /sign-in-code-chip/);
  assert.match(html, /749382/);
  assert.equal(ReactDOMServer.renderToString(React.createElement(SignInCodeChip, { thread: thread(old) })), '');
  assert.equal(
    ReactDOMServer.renderToString(React.createElement(SignInCodeChip, { thread: thread(fresh), messages: [] })),
    ''
  );
});

test('message header button: reads the HTML body and marks old codes as expired', () => {
  const message = {
    id: 'm2',
    subject: 'Votre code de vérification Doctolib',
    date: new Date(Date.now() - 60 * 60000),
    body: '<h1>Code de v&eacute;rification</h1><p>Saisissez le code suivant</p><div><p>957212</p></div>',
    snippet: '',
  };
  const html = ReactDOMServer.renderToString(React.createElement(SignInCodeHeader, { message }));
  assert.match(html, /957212/);
  assert.match(html, /expired/);
  assert.match(html, /Copier/);
  const none = { ...message, id: 'm3', subject: 'Hello', body: '<p>See you at 18h30</p>' };
  assert.equal(ReactDOMServer.renderToString(React.createElement(SignInCodeHeader, { message: none })), '');
});

test('copyCode resolves @electron/remote from Mailspring and confirms the write', async () => {
  const { copyCode, resetClipboardCache } = require('../lib/clipboard');
  resetClipboardCache();
  clipboardState.text = '';
  assert.equal(await copyCode('246971'), true);
  assert.equal(clipboardState.text, '246971');
});

test('copyCode reports failure when no clipboard is reachable', async () => {
  const { copyCode, resetClipboardCache } = require('../lib/clipboard');
  const remote = fakes['@electron/remote'];
  delete fakes['@electron/remote'];
  resetClipboardCache();
  const warn = console.warn;
  const error = console.error;
  console.warn = () => {};
  console.error = () => {};
  try {
    assert.equal(await copyCode('111222'), false);
  } finally {
    console.warn = warn;
    console.error = error;
    fakes['@electron/remote'] = remote;
    resetClipboardCache();
  }
});

test('copy and archive: off by default, adds a second button when enabled', async () => {
  main.activate();
  const received = [];
  const options = () => ({
    title: 'Substack',
    subtitle: '246971 is your Substack verification code',
    body: 'Voici votre code',
    threadId: 't1',
    canReply: true,
    actions: [
      { type: 'button', text: 'Mark as Read' },
      { type: 'button', text: 'Archive' },
    ],
    onActivate: (e) => received.push(e),
  });

  await fakeNotifications.displayNotification(options());
  assert.deepEqual(
    fakeNotifications.calls.pop().actions.map((a) => a.text),
    ['Copier le code 246971', 'Mark as Read', 'Archive']
  );

  AppEnv.config.set('sign-in-codes.copyAndArchive', true);
  await fakeNotifications.displayNotification(options());
  const sent = fakeNotifications.calls.pop();
  assert.deepEqual(
    sent.actions.map((a) => a.text),
    ['Copier le code 246971', 'Copier et archiver', 'Mark as Read', 'Archive']
  );

  clipboardState.text = '';
  sent.onActivate({ activationType: 'action', actionIndex: 1 });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(clipboardState.text, '246971');
  assert.deepEqual(queuedTasks.splice(0), [
    { type: 'unread', ids: ['t1'], unread: false },
    { type: 'archive', ids: ['t1'] },
  ]);
  assert.equal(fakeNotifications.calls.pop().title, 'Code 246971 copié, mail archivé');

  // Mailspring's own "Archive" button keeps working, with its original index.
  sent.onActivate({ activationType: 'action', actionIndex: 3 });
  assert.deepEqual(received, [{ activationType: 'action', actionIndex: 1 }]);

  AppEnv.config.set('sign-in-codes.copyAndArchive', false);
  main.deactivate();
});

test('message header shows "Copier et archiver" only when enabled', () => {
  const message = {
    id: 'm9',
    threadId: 't1',
    subject: '246971 is your Substack verification code',
    date: new Date(),
    body: '<p>Voici votre code</p>',
    snippet: '',
  };
  const off = ReactDOMServer.renderToString(React.createElement(SignInCodeHeader, { message }));
  assert.doesNotMatch(off, /Copier et archiver/);
  AppEnv.config.set('sign-in-codes.copyAndArchive', true);
  const on = ReactDOMServer.renderToString(React.createElement(SignInCodeHeader, { message }));
  assert.match(on, /Copier et archiver/);
  AppEnv.config.set('sign-in-codes.copyAndArchive', false);
});

test('preferences tab renders every setting, with fallback markup', () => {
  const Prefs = require('../lib/components/preferences').default;
  AppEnv.config.set('sign-in-codes.maxAgeMinutes', 7);
  const html = ReactDOMServer.renderToString(React.createElement(Prefs));
  assert.match(html, /container-sign-in-codes/);
  assert.match(html, /Afficher le code devant le sujet pendant/);
  assert.match(html, /Bouton Copier sur les notifications/);
  assert.match(html, /Bouton Copier et archiver/);
  assert.match(html, /Vider le presse-papiers après/);
  // A value set by hand in config.json stays visible and selected.
  assert.match(html, /<option selected="" value="7">7 min<\/option>/);
  // Copy and archive is off by default.
  assert.match(html, /aria-label="Bouton Copier et archiver"\/>/);
  assert.doesNotMatch(html, /checked="" aria-label="Bouton Copier et archiver"/);
  AppEnv.config.set('sign-in-codes.maxAgeMinutes', undefined);
});

test('preferences tab uses Mailspring settings components when they exist', () => {
  const Prefs = require('../lib/components/preferences').default;
  const kit = fakes['mailspring-component-kit'];
  kit.SettingsGroup = ({ heading, children }) =>
    React.createElement('div', { className: 'settings-group', 'data-heading': heading }, children);
  kit.SettingsRow = ({ label, children }) =>
    React.createElement('div', { className: 'settings-row', 'data-label': label }, children);
  kit.Switch = ({ checked }) => React.createElement('div', { className: `slide-switch${checked ? ' active' : ''}` });
  try {
    const html = ReactDOMServer.renderToString(React.createElement(Prefs));
    assert.equal((html.match(/class="settings-group"/g) || []).length, 3);
    assert.equal((html.match(/class="settings-row"/g) || []).length, 4);
    assert.equal((html.match(/slide-switch active/g) || []).length, 1);
    assert.doesNotMatch(html, /sign-in-codes-prefs-group/);
  } finally {
    delete kit.SettingsGroup;
    delete kit.SettingsRow;
    delete kit.Switch;
  }
});
