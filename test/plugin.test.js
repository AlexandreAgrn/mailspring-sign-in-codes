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

const fakes = {
  'mailspring-exports': {
    React,
    getCurrentLocale: () => 'fr',
    NativeNotifications: fakeNotifications,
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
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request in fakes) return fakes[request];
  return originalLoad.call(this, request, parent, isMain);
};

global.AppEnv = {
  isMainWindow: () => true,
  getLoadSettings: () => ({ resourcePath: __dirname }),
  config: { get: (key) => (key === 'sign-in-codes.clearClipboardAfterSeconds' ? 0 : undefined) },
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
  main.deactivate();
  assert.equal(registered.length, 0);
  assert.equal(fakeNotifications.displayNotification, before);
});

test('notification with a code gets a Copy button first, other actions keep their index', async () => {
  main.activate();
  const received = [];
  await fakeNotifications.displayNotification({
    title: 'Doctolib',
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
