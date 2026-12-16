// Run with `npm test` (compiles first). Uses Node's built-in test runner.
const test = require('node:test');
const assert = require('node:assert/strict');
const { detectCode } = require('../lib/detector');
const { htmlToText, snippetFromHtml } = require('../lib/html-to-text');
const realEmails = require('./fixtures/real-emails.json');

function checkAll(cases, run) {
  const failures = [];
  for (const [input, expected] of cases) {
    const actual = run(input);
    if (actual !== expected) failures.push({ input, expected, actual });
  }
  assert.deepEqual(failures, []);
}

const code = (text, subject) => {
  const m = detectCode({ subject, text });
  return m ? m.code : null;
};

// Message shapes adapted from the 2FHey parser tests (CC0 1.0, https://github.com/SoFriendly/2fhey).
// Cases tied to one bank's custom pattern or to SMS sender numbers are left out.
const TWOFHEY_POSITIVES = [
  ["Your Apple ID Code is: 654321. Don't share it with anyone.", '654321'],
  ['123456 is your Amazon OTP. Do not share it with anyone.', '123456'],
  ['Your code: 456789', '456789'],
  ['Your verification code is 789012', '789012'],
  ['Your security code is: 654321', '654321'],
  ['Your login code: 123456', '123456'],
  ['Your one-time password is 987654', '987654'],
  ['Your validation code is 456123', '456123'],
  ['Your confirmation code: 789456', '789456'],
  ['132637 is your Link verification code.', '132637'],
  ['Your portal verification code is : jh7112 Msg&Data rates may apply.', 'jh7112'],
  // Google shows the "G-" prefix in its own field: only the digits are typed.
  ['G-123456 is your Google verification code.', '123456'],
  ['ABC123 is your verification code', 'ABC123'],
  ['GEICO: Your verification code is: ABC123. It expires in 10 minutes.', 'ABC123'],
  ['Your code is AB12C.', 'AB12C'],
  [
    "Truist Alerts: To verify the JAILATM CO transaction on card 0323, use 582270. We won't contact you for this code.",
    '582270',
  ],
  [
    "From: Chase\nWe'll NEVER call you to ask for this code.\nOne-Time Code:12345678\nOnly use this online. Code expires in 30 min.",
    '12345678',
  ],
  [
    '123456 is the OTP for transaction on your Kotak Bank Card valid for 15 mins. DONT SHARE OTP WITH ANYONE.',
    '123456',
  ],
  ['【知乎】你的验证码是 700185，此验证码用于登录知乎或重置密码。10 分钟内有效。', '700185'],
  ['【京东】验证码：548393，您正在新设备上登录。', '548393'],
  ['קוד האימות שלך הוא 123456', '123456'],
  ['Please use SGD-123456 within 3 minutes to authorize this transaction.', '123456'],
  ['12345678\nValid 5 minutes. Do not share.', '12345678'],
  ['Ihr Bestätigungscode ist: AB3C45', 'AB3C45'],
  [
    "OTP to MAKE A NEW PAYMENT of GBP 9.94 to 560027 & 27613445. Call us if this wasn't you. NEVER share this code, not even with Cater Allen staff 699486",
    '699486',
  ],
  ['Your verification code is 123 456', '123456'],
  ['Your code: 123-456', '123456'],
  ['Your Google verification code is 123456', '123456'],
  ['New login from +1 (415) 555-2671. Your code is 887766.', '887766'],
  ["Your verification code is 123456. Call us at 555-123-4567 if this wasn't you.", '123456'],
  ['Call 555.123.4567 to opt out. Your code: 246810', '246810'],
  ['Your code is 445566. Questions? Text 787473.', '445566'],
  ['Verification code 998877. Support: +447911123456.', '998877'],
  ['Use code 528491 to log in.', '528491'],
  ['Your code 654321 expires at 10:30 am on the 25th.', '654321'],
  ['Your code is 246813. Details: https://example.com/verify/999999', '246813'],
  ['Your verification code is 482913. Reply Stop2End to opt out', '482913'],
  ['Your PIN is 7391', '7391'],
  ['Your PINs are 7391 and 8264', '7391'],
  ['Your codes are 123456 and 654321', '123456'],
  ['Use the auth code 246810 to log in.', '246810'],
  ['Your OTP: 482913', '482913'],
  ['Use 2FA code 135790 now', '135790'],
  ['Ihr Sicherheitscode ist 123456', '123456'],
  ['Ihr Verifizierungscode lautet 654321', '654321'],
];

const TWOFHEY_NEGATIVES = [
  'Call us to verify your account at 555-123-4567.',
  'Your verification call will come from +1 415 555 2671.',
  'To verify, text HELP to 466453.',
  '787473',
  'Verification message from 787473',
  'Your verification code request was received. Ref 4155552671123.',
  'code: 4155552671',
  'Your payment of 1234.56 was confirmed at 10:30 on 12/25/2025.',
  'Verify at https://example.com/session/12345678',
  'Please verify your account at example.com/account. Reply Stop2End to opt out',
  'Please verify your account at example.com/account. Reply STOP2END to opt out',
  'Please verify your account at example.com/account.\n\nEnd2End',
  'His authoritarian agenda is a threat. We won in 2024 and can win again. Give $15 today.',
  'Thanks for helping us grow. Our 2024 goal is on track.',
  'Will you chip in $15 to our campaign? i.example.com/ppiNg4AP\n\nStop2End',
  'Chip in today: https://example.com/donate?refcode=abc\n\nSD26',
  'Hey, meet me at 123456 Main St',
  'Running 15 minutes late, sorry!',
];

// Email-shaped cases written for this plugin (fictional senders and values).
const EMAIL_POSITIVES = [
  [
    { subject: 'Code de sécurité du compte', text: 'Utilisez le code de sécurité suivant pour le compte al*****@exemple.fr.\nCode de sécurité : 4821\nSi vous ne reconnaissez pas ce compte, cliquez ici.' },
    '4821',
  ],
  [
    { subject: 'Votre code de connexion', text: 'Votre code à usage unique est : 205718. Ne communiquez jamais ce code.' },
    '205718',
  ],
  [
    { subject: 'Sign in to Example', text: 'Please enter this code to sign in:\n\n482 913\n\nThis code expires in 15 minutes. Example Inc, 1 Main Street, Springfield, CA 90210' },
    '482913',
  ],
  [
    { subject: 'Ihr Anmeldecode', text: 'Ihr Anmeldecode für Ihr Konto lautet 739204. Er ist 10 Minuten gültig.' },
    '739204',
  ],
  [{ subject: '[Example] Please verify your device', text: 'Verification code: 81920374\nIf you did not attempt to sign in, change your password.' }, '81920374'],
  [{ subject: 'Your Example code: 662107', text: 'Hi, here is the code you requested.' }, '662107'],
  [{ subject: 'Confirm your email', text: 'Enter the confirmation code below in the app.\n\n3047\n\nThe code is valid for 30 minutes.' }, '3047'],
  // An email address before the code is not a postal address.
  [{ subject: 'Verify your email', text: 'To verify your email address: 482913\nThis code expires in 10 minutes.' }, '482913'],
  [{ subject: 'Security code', text: 'Your security code for Example Securities is 551902.' }, '551902'],
];

const EMAIL_NEGATIVES = [
  { subject: 'Confirmation de votre commande', text: 'Commande n° 4589123 confirmée. Montant : 125,90 €. Livraison prévue le 03/12/2026.' },
  { subject: 'Your order has shipped', text: 'Your order #112-3345678-1234567 has shipped. Track your package: 1Z999AA10123456784' },
  { subject: 'Offre spéciale', text: 'Code promo : SAVE2026 valable jusqu’au 31/12/2026 sur tout le site.' },
  { subject: 'Offre spéciale', text: 'Utilisez le code BIENVENUE10 pour bénéficier de 10% de réduction.' },
  { subject: 'Votre facture', text: 'Votre facture FA-2026-0042 d’un montant de 1 250,00 € est disponible. Code client : 98765.' },
  { subject: 'Newsletter', text: 'Le code civil a été modifié en 2025. Trois articles à lire cette semaine.' },
  { subject: 'Votre dossier', text: 'Votre numéro de dossier est 123456. Notre service client vous recontactera.' },
  { subject: 'Livraison', text: 'Votre colis 87654321 est en cours de livraison. Code postal 75011.' },
  { subject: 'Relevé', text: 'Votre solde au 30/11/2026 est de 2 345,67 €. Confirmé le 30/11/2026 à 18h52.' },
  { subject: 'Réservation confirmée', text: 'Votre réservation 4417 est confirmée pour le 12 décembre. Vol AF1234 départ 10:35.' },
  { subject: 'Security alert', text: 'A new sign-in to your account was detected on 30/11/2026 at 18:52 from Paris, 75008 FRANCE.' },
  // Bank footers: postal codes with a country prefix, registered addresses, regulators.
  { subject: 'Shared expenses, made simple', text: 'Investment services are provided by Example Securities UAB (company code: 300000000, address: Example ave. 1, Vilnius, the Republic of Lithuania, LT-01100), which is an investment firm authorised by the Bank of Lithuania.' },
  { subject: 'News', text: 'Crypto products are provided by Example Digital Ltd, registered address Example Street, 7, Office 2, 3052, Limassol, Cyprus, licensed by the Cyprus Securities and Exchange Commission.' },
  { subject: 'Ihre Rechnung', text: 'Example GmbH, Anschrift: Beispielstraße 1, D-80331 München. Bestätigung Ihrer Bestellung folgt.' },
  { subject: 'Votre relevé', text: 'Example SA, siège social : 10 rue Exemple, CH-1201 Genève, autorisée par la FINMA. Code de sécurité de la carte : voir au dos.' },
];

test('2FHey message shapes: codes found', () => {
  checkAll(TWOFHEY_POSITIVES, (text) => code(text));
});

test('2FHey message shapes: no false positives', () => {
  checkAll(TWOFHEY_NEGATIVES.map((t) => [t, null]), (text) => code(text));
});

test('email shapes: codes found', () => {
  checkAll(EMAIL_POSITIVES, (input) => code(input.text, input.subject));
});

test('email shapes: no false positives', () => {
  checkAll(EMAIL_NEGATIVES.map((i) => [i, null]), (input) => code(input.text, input.subject));
});

test('real emails (anonymized): full text and 400-char snippet', () => {
  for (const f of realEmails) {
    assert.equal(code(f.text, f.subject), f.expected, `${f.name} full text`);
    const snippet = f.text.replace(/\s+/g, ' ').slice(0, 400);
    assert.equal(code(snippet, f.subject), f.expected, `${f.name} snippet`);
    assert.equal(code(snippet, null), f.expected, `${f.name} snippet without subject`);
  }
});

test('subject wins over body', () => {
  const m = detectCode({ subject: '749382 est votre code', text: 'Votre code : 111222' });
  assert.deepEqual([m.code, m.source], ['749382', 'subject']);
});

test('htmlToText drops head, styles, comments and hidden preheaders', () => {
  const html =
    '<html><head><title>T</title><style>.a{color:red}</style></head><body>' +
    '<div style="display:none">Preheader 999999</div><!-- 888888 -->' +
    '<p>Votre code&nbsp;:</p><p><b>123&#32;456</b></p><p>Valable 10&nbsp;minutes.</p></body></html>';
  const text = htmlToText(html);
  assert.ok(!/999999|888888|color/.test(text), text);
  assert.equal(code(text), '123456');
  assert.equal(snippetFromHtml(html), 'Votre code : 123 456 Valable 10 minutes.');
});
