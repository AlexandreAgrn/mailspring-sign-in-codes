// Detects one-time sign-in codes (OTP) in an email subject and body text.
// Pure module: no Mailspring or DOM dependency, so it can be unit-tested in Node.

export interface CodeMatch {
  code: string;
  source: 'subject' | 'text';
  index: number;
}

export interface DetectInput {
  subject?: string | null;
  text?: string | null;
}

type Strength = 1 | 2 | 3;

interface Keyword {
  start: number;
  end: number;
  strength: Strength;
}

interface Candidate {
  code: string;
  start: number;
  end: number;
  alnum: boolean;
}

// Max distance (in characters) between a keyword and a digits-only code.
const WINDOW: Record<Strength, number> = { 3: 80, 2: 80, 1: 40 };

// Keywords, matched on lowercase text with accents folded (é -> e).
const STRONG_KEYWORDS = [
  '\\bverif\\w*',
  '\\botp\\b',
  '\\b2fa\\b',
  '\\bmfa\\b',
  '\\btwo[- ]factor',
  '\\b2[- ]factor',
  '\\bdeux facteurs\\b',
  '\\b2 facteurs\\b',
  '\\bzwei[- ]faktor',
  '\\bone[- ]time\\b',
  '\\bsingle[- ]use\\b',
  '\\busage unique\\b',
  '\\beinmal\\w*',
  '\\bpasscode\\b',
  '\\bpins?\\b',
  '\\blog[- ]?in\\b',
  '\\bsign(?:ing)?[- ]?in\\b',
  '\\bconnexion\\b',
  '\\bconnecter\\b',
  '\\bconnectez\\b',
  '\\banmeld\\w*',
  '\\beinlogg\\w*',
  '\\biniciar sesion\\b',
  '\\baccedi\\b',
  '\\bauthenti\\w*',
  '\\bautenti\\w*',
  '\\bauth\\b',
  '\\bauthori[sz]\\w*',
  '\\bautoris\\w*',
  '\\bconfirm\\w*',
  '\\bbestatig\\w*',
  '\\bvalidation\\b',
  '\\bactivat\\w*',
  '\\bactivation\\b',
  '\\baktivier\\w*',
  // "securities" (financial instruments) is common in bank footers and is not about sign-in.
  '\\bsecur(?!ities\\b)\\w*',
  '\\bsicherheit\\w*',
  '\\bseguridad\\b',
  '\\bsicurezza\\b',
  '验证码',
  '驗證碼',
  '校验码',
  '动态码',
  'קוד',
];

const GENERIC_KEYWORDS = ['\\b\\w*code[sn]?\\b', '\\bcodigo\\b', '\\bcodice\\b', '\\bkod\\b'];

const MEDIUM_KEYWORDS = ['\\bexpir\\w*', '\\bvalable\\b', '\\bvalid\\b', '\\bgultig\\b'];

// Phrases containing "code" that are not about sign-in codes. Masked before keyword search.
const ANTI_KEYWORDS =
  /\b(?:(?:code|codes) (?:postal|promo|promotionnel|client|article|produit|civil|du travail|de la route|source|ape|naf|couleur|barre|reduction|de reduction|cadeau|parrainage|d'acces wi-?fi)|(?:postal|zip|promo|discount|gift|voucher|coupon|referral|source|dress|area|country|bar|qr|country) codes?|barcode|postcode|zipcode|promocode|qrcode)\b/g;

// Regulatory boilerplate in bank and broker footers ("authorised by the Bank of Lithuania",
// "authorized and regulated by the FCA"). Masked like ANTI_KEYWORDS.
const REGULATORY_PHRASES =
  /\b(?:authori[sz]ed (?:by the|and regulated)|regulated by the|autorisee? par l|agreee? par l|zugelassen (?:von|durch) der)\b/g;

const STRONG_RE = new RegExp(STRONG_KEYWORDS.join('|'), 'g');
const GENERIC_RE = new RegExp(GENERIC_KEYWORDS.join('|'), 'g');
const MEDIUM_RE = new RegExp(MEDIUM_KEYWORDS.join('|'), 'g');

// Words that, when one of the two words right before a candidate, mean it is not a code.
const NEGATIVE_PRECEDING =
  /^(?:n°|nº|no|nr|num|numero|number|nummer|order|commande|facture|invoice|ref|reference|referenz|dossier|client|customer|kunde|tracking|suivi|colis|parcel|package|reservation|booking|buchung|card|carte|karte|ending|terminant|iban|bic|siret|siren|tva|vat|tel|telephone|phone|fax|mobile|portable|text|sms|call|appelez|appeler|from|to|au|and|et|und|&|pmb|bp|cedex|ca|ny|tx|fl|suite|apt|ste|eur|euro|euros|usd|gbp|chf|cad|aud|montant|amount|total|prix|price|solde|balance)$/;

// Code-like word right before (tight form: "code is 123456", "OTP: 123456").
const TIGHT_BEFORE =
  /(?:\w*code|otp|pin|passcode|password|mot de passe|passwort|kennwort|codigo|codice|验证码|驗證碼)(?:\s*(?:is|est|ist|lautet|es|e|sera|是|为|:|：|=|-))*\s*$/;

// Tight form after: "123456 is your Amazon OTP", "749382 est votre code de vérification".
const TIGHT_AFTER =
  /^\s+(?:is|est|ist|es|e)\s+(?:your|the|votre|ton|le|la|ihr|dein|tu|il)\b(?:\s+\S+){0,4}?\s+(?:\w*code|otp|pin|passcode|password|mot de passe)\b/;

const PROMO_CONTEXT =
  /\b(?:promo\w*|discount|reduction|remise|coupon|voucher|gutschein|rabatt|soldes|% off|% de reduction)\b/;

const URL_RE = /\b(?:https?:\/\/|www\.)\S+|\b[\w.-]+\.[a-z]{2,}\/\S*|\b[\w.+-]+@[\w-]+\.[\w.-]+/gi;

// Digits: 4-8 in a row, or two groups of 3-4 separated by a space or a dash.
const DIGIT_RE = /(?<![\p{L}\p{N}_])(\d{3,4}[ \u00a0-]\d{3,4}|\d{4,8})(?![\p{L}\p{N}_])/gu;
// Alphanumeric: 4-8 letters and digits, at least one of each (checked later).
const ALNUM_RE = /(?<![\p{L}\p{N}_\-./@])([A-Za-z0-9]{4,8})(?![\p{L}\p{N}_@])/gu;

function foldChar(c: string): string {
  const f = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return f.length === 1 ? f : c;
}

/** Lowercase and strip accents while keeping string length (indices stay aligned). */
export function fold(s: string): string {
  let out = '';
  for (const c of s) {
    const lower = c.toLowerCase();
    const f = lower.length === c.length ? foldChar(lower) : c;
    out += f.length === c.length ? f : c;
  }
  return out;
}

function blank(s: string, re: RegExp): string {
  return s.replace(re, (m) => ' '.repeat(m.length));
}

function normalizeSpaces(s: string): string {
  // Same-length replacements only, to keep indices stable.
  return s.replace(/[\u00a0\u2007\u202f]/g, ' ').replace(/[\u200b-\u200d\ufeff]/g, ' ');
}

function findKeywords(folded: string): Keyword[] {
  const masked = blank(blank(folded, ANTI_KEYWORDS), REGULATORY_PHRASES);
  const out: Keyword[] = [];
  const scan = (re: RegExp, strength: Strength) => {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(masked))) {
      if (m[0].length === 0) {
        re.lastIndex++;
        continue;
      }
      out.push({ start: m.index, end: m.index + m[0].length, strength });
    }
  };
  scan(STRONG_RE, 3);
  scan(GENERIC_RE, 2);
  scan(MEDIUM_RE, 1);
  return out;
}

// Country letters used in front of European postal codes, then the dash. Single letters are
// the old vehicle codes (D, F, A, B...), two letters the ISO codes. "G-" (Google) is not one.
const COUNTRY_PREFIX =
  /(?:^|[^\p{L}])(?:A|B|D|E|F|H|I|L|N|P|S|AD|AT|BE|BG|CH|CY|CZ|DE|DK|EE|ES|FI|FL|FR|GR|HR|HU|IE|IS|IT|LI|LT|LU|LV|MC|MT|NL|NO|PL|PT|RO|SE|SI|SK|SM)-$/u;

// A postal address just before the number, in the same clause: "address: ..., LT-08130",
// "registered office: 10 avenue ...". An email or IP address is not one.
const ADDRESS_BEFORE =
  /(?:\b(?:registered|postal|mailing|business|head office|office|street) address|(?<!e-?mail )(?<!ip )\baddress\s*:|\badresse\s*(?:postale|du siege)?\s*:|\bsiege social|\bregistered office|\bhead office|\banschrift\b|\bindirizzo\b|\bdireccion\b)[^;!?\n]*$/;

function isDigit(c: string | undefined): boolean {
  return c !== undefined && c >= '0' && c <= '9';
}

function isLetter(c: string | undefined): boolean {
  return c !== undefined && /\p{L}/u.test(c);
}

/** Rejects numbers that are part of a date, time, amount, phone number, reference, etc. */
function rejectByBoundaries(text: string, start: number, end: number): boolean {
  const p = text[start - 1];
  const pp = text[start - 2];
  const n = text[end];
  const nn = text[end + 1];

  if (p !== undefined && '+#@=&€$£¥©/\\%'.includes(p)) return true;
  if (p !== undefined && '-.:,'.includes(p) && isDigit(pp)) return true;
  if (p === '-' && !isLetter(pp)) return true;
  // European postal code with its country prefix: "LT-08130", "D-80331", "CH-8001".
  if (p === '-' && end - start <= 5 && COUNTRY_PREFIX.test(text.slice(Math.max(0, start - 4), start))) {
    return true;
  }
  if (n !== undefined && '%€$£¥@/'.includes(n)) return true;
  if (n !== undefined && '-.:,'.includes(n) && isDigit(nn)) return true;
  // A space-separated group followed or preceded by more digits is a longer number.
  if (p === ' ' && isDigit(pp)) return true;
  if (n === ' ' && isDigit(nn)) return true;
  return false;
}

function precedingWords(folded: string, start: number, count: number): string[] {
  const before = folded.slice(Math.max(0, start - 40), start);
  const words = before
    .split(/[\s:：.,;!?()[\]"'«»“”*|]+/)
    .filter((w) => w.length > 0);
  return words.slice(-count);
}

function rejectByContext(folded: string, start: number, end: number): boolean {
  for (const w of precedingWords(folded, start, 2)) {
    if (NEGATIVE_PRECEDING.test(w)) return true;
  }
  const after = folded.slice(end, end + 20);
  if (/^\s*(?:€|eur\b|euros?\b|\$|usd\b|gbp\b|chf\b|%|h\d|km\b|kg\b|mb\b|gb\b|ko\b|mo\b|go\b)/.test(after)) {
    return true;
  }
  // Postal code followed by an uppercase city, after a comma: ", 75008 PARIS".
  const rawPrev = folded.slice(Math.max(0, start - 3), start).trim();
  if (rawPrev.endsWith(',') && /^\s+\p{L}{3,}/u.test(after)) {
    return true;
  }
  if (ADDRESS_BEFORE.test(folded.slice(Math.max(0, start - 80), start))) return true;
  const around = folded.slice(Math.max(0, start - 40), end + 40);
  if (PROMO_CONTEXT.test(around)) return true;
  return false;
}

function isTight(folded: string, start: number, end: number): boolean {
  const before = folded.slice(Math.max(0, start - 40), start);
  if (TIGHT_BEFORE.test(before)) return true;
  const after = folded.slice(end, end + 80);
  return TIGHT_AFTER.test(after);
}

function isYear(code: string): boolean {
  return /^(?:19|20)\d\d$/.test(code);
}

function nearestKeyword(keywords: Keyword[], start: number, end: number) {
  let best: { distance: number; strength: Strength } | null = null;
  for (const k of keywords) {
    let distance: number;
    if (k.end <= start) distance = start - k.end;
    else if (k.start >= end) distance = k.start - end;
    else continue; // overlapping, e.g. inside a word
    if (distance > WINDOW[k.strength]) continue;
    const score = k.strength * 10 - distance / 4;
    const bestScore = best ? best.strength * 10 - best.distance / 4 : -Infinity;
    if (score > bestScore) best = { distance, strength: k.strength };
  }
  return best;
}

function findCandidates(text: string): Candidate[] {
  const out: Candidate[] = [];
  const seen = new Set<number>();
  DIGIT_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = DIGIT_RE.exec(text))) {
    const raw = m[1];
    const start = m.index;
    const end = start + raw.length;
    if (rejectByBoundaries(text, start, end)) continue;
    out.push({ code: raw.replace(/[ \u00a0-]/g, ''), start, end, alnum: false });
    seen.add(start);
  }
  ALNUM_RE.lastIndex = 0;
  while ((m = ALNUM_RE.exec(text))) {
    const raw = m[1];
    if (!/\d/.test(raw) || !/[A-Za-z]/.test(raw)) continue;
    const start = m.index;
    const end = start + raw.length;
    if (seen.has(start)) continue;
    if (rejectByBoundaries(text, start, end)) continue;
    out.push({ code: raw, start, end, alnum: true });
  }
  return out;
}

interface Scored extends CodeMatch {
  score: number;
}

function detectIn(raw: string, source: 'subject' | 'text'): Scored | null {
  const text = blank(normalizeSpaces(raw), URL_RE);
  const folded = fold(text);
  const keywords = findKeywords(folded);
  if (keywords.length === 0) return null;

  let best: Scored | null = null;
  for (const c of findCandidates(text)) {
    const tight = isTight(folded, c.start, c.end);
    const near = nearestKeyword(keywords, c.start, c.end);
    if (!tight) {
      if (c.alnum) continue;
      if (isYear(c.code)) continue;
      if (!near) continue;
    }
    if (!tight && rejectByContext(folded, c.start, c.end)) continue;
    if (tight && PROMO_CONTEXT.test(folded.slice(Math.max(0, c.start - 40), c.end + 40))) continue;

    const score =
      (tight ? 100 : 0) + (near ? near.strength * 10 - near.distance / 4 : 0) + (c.alnum ? 0 : 1);
    if (!best || score > best.score) {
      best = { code: c.code, source, index: c.start, score };
    }
  }
  return best;
}

/**
 * Returns the most likely sign-in code in the subject or the text, or null.
 * The subject wins when both contain one: it is short and written for the code.
 */
export function detectCode({ subject, text }: DetectInput): CodeMatch | null {
  const inSubject = subject ? detectIn(subject, 'subject') : null;
  if (inSubject) return { code: inSubject.code, source: inSubject.source, index: inSubject.index };
  const inText = text ? detectIn(text, 'text') : null;
  if (inText) return { code: inText.code, source: inText.source, index: inText.index };
  return null;
}
