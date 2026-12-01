"use strict";
// Minimal HTML to text conversion for code detection. Regex-based on purpose:
// it runs in Node for tests and avoids building a DOM for every message.
Object.defineProperty(exports, "__esModule", { value: true });
exports.htmlToText = htmlToText;
exports.snippetFromHtml = snippetFromHtml;
const ENTITIES = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    eacute: 'é',
    egrave: 'è',
    ecirc: 'ê',
    agrave: 'à',
    acirc: 'â',
    ccedil: 'ç',
    ocirc: 'ô',
    ucirc: 'û',
    ugrave: 'ù',
    icirc: 'î',
    iuml: 'ï',
    euml: 'ë',
    auml: 'ä',
    ouml: 'ö',
    uuml: 'ü',
    szlig: 'ß',
    middot: '·',
    copy: '©',
    rsquo: '’',
    lsquo: '‘',
    ldquo: '“',
    rdquo: '”',
    hellip: '…',
    ndash: '–',
    mdash: '—',
    laquo: '«',
    raquo: '»',
    euro: '€',
};
const BLOCK_TAGS = /<\/?(?:p|div|br|tr|td|th|li|ul|ol|table|tbody|thead|h[1-6]|section|article|header|footer|center|blockquote|pre|hr)\b[^>]*>/gi;
function htmlToText(html) {
    if (!html)
        return '';
    let s = html;
    s = s.replace(/<!--[\s\S]*?-->/g, ' ');
    s = s.replace(/<(head|style|script|title|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, ' ');
    // Elements hidden with inline styles often carry preheader filler or anti-clipping digits.
    s = s.replace(/<(div|span|p)\b[^>]*style\s*=\s*"[^"]*(?:display\s*:\s*none|max-height\s*:\s*0|opacity\s*:\s*0)[^"]*"[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
    s = s.replace(BLOCK_TAGS, '\n');
    s = s.replace(/<[^>]+>/g, ' ');
    s = s.replace(/&#x([0-9a-f]+);/gi, (_, h) => safeFromCodePoint(parseInt(h, 16)));
    s = s.replace(/&#(\d+);/g, (_, d) => safeFromCodePoint(parseInt(d, 10)));
    s = s.replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);
    s = s.replace(/[ \t\r\f\v\u00a0]+/g, ' ');
    s = s.replace(/ *\n[\s]*/g, '\n');
    return s.trim();
}
function safeFromCodePoint(cp) {
    try {
        return String.fromCodePoint(cp);
    }
    catch (e) {
        return ' ';
    }
}
/** Approximates the snippet Mailspring stores: body text, whitespace flattened, 400 chars. */
function snippetFromHtml(html, length = 400) {
    return htmlToText(html).replace(/\s+/g, ' ').trim().slice(0, length);
}
