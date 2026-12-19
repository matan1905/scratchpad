export type Dir = 'rtl' | 'ltr';

// Hebrew, Arabic, Syriac, Thaana, NKo and their presentation forms.
const RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
const WORD = /\p{L}[\p{L}\p{M}'’"״׳-]*/gu;
const SCAN_LIMIT = 600;

/**
 * Direction a line of prose should flow in, or null when it has no letters
 * (empty, numbers, punctuation, a bare list marker).
 *
 * Each word votes for its script, weighted by length up to 3 letters so a
 * stray "x" or "a" can't outvote a Hebrew word, while short Hebrew words
 * (written without vowels) aren't outweighed by long English ones. The first
 * word gets a small bonus, which also settles ties.
 */
export function detectDir(text: string): Dir | null {
  const sample = text.length > SCAN_LIMIT ? text.slice(0, SCAN_LIMIT) : text;
  let rtl = 0;
  let ltr = 0;
  let first = true;
  for (const m of sample.matchAll(WORD)) {
    const letters = m[0].replace(/[^\p{L}]/gu, '').length;
    const weight = Math.min(letters, 3) + (first ? 1.5 : 0);
    if (RTL_CHAR.test(m[0][0])) rtl += weight;
    else ltr += weight;
    first = false;
  }
  if (!rtl && !ltr) return null;
  return rtl > ltr ? 'rtl' : 'ltr';
}

/** Direction for a whole chunk of text, judged from its first line that has letters. */
export function dirOfText(text: string): Dir | null {
  for (const line of text.split('\n', 200)) {
    const d = detectDir(line);
    if (d) return d;
  }
  return null;
}

const TITLE_MAX = 80;

/** A note's title is its first line with any text on it. */
export function titleOf(text: string): string {
  for (const raw of text.split('\n', 50)) {
    const line = raw.replace(/^\s*(?:#+|[-*•>]|\d+[.)]|\[[ xX]?\])\s+/, '').trim();
    if (line) return line.length > TITLE_MAX ? line.slice(0, TITLE_MAX).trimEnd() + '…' : line;
  }
  return '';
}

/** The text after the title line, flattened to one line for previews. */
export function bodyPreview(text: string, max = 140): string {
  const start = text.search(/\S/);
  if (start < 0) return '';
  const nl = text.indexOf('\n', start);
  if (nl < 0) return '';
  const rest = text.slice(nl + 1).replace(/\s+/g, ' ').trim();
  return rest.length > max ? rest.slice(0, max) : rest;
}

/** Where `query` first occurs in `text`, ignoring case and Hebrew vowel points. */
export function findMatch(text: string, query: string): { from: number; to: number } | null {
  const q = foldCase(query.trim());
  if (!q) return null;
  const { folded, origin } = foldWithMap(text);
  const at = folded.indexOf(q);
  if (at < 0) return null;
  return { from: origin[at], to: at + q.length < origin.length ? origin[at + q.length] : text.length };
}

/** A one-line excerpt around the first match of `query`, or null if absent. */
export function matchExcerpt(
  text: string,
  query: string,
  radius = 50,
): { before: string; match: string; after: string } | null {
  const hit = findMatch(text, query);
  if (!hit) return null;
  const from = Math.max(0, hit.from - radius);
  const to = Math.min(text.length, hit.to + radius);
  const flat = (s: string) => s.replace(/\s+/g, ' ');
  return {
    before: (from > 0 ? '…' : '') + flat(text.slice(from, hit.from)).trimStart(),
    match: flat(text.slice(hit.from, hit.to)),
    after: flat(text.slice(hit.to, to)).trimEnd() + (to < text.length ? '…' : ''),
  };
}

const MARK = /[\u0591-\u05C7]/;

/**
 * Lowercase and drop Hebrew vowel points and cantillation marks, so a
 * search for "שלום" finds "שָׁלוֹם".
 */
export function foldCase(s: string): string {
  return s.toLowerCase().replace(/[\u0591-\u05C7]/g, '');
}

/** foldCase plus, for each folded char, its index in the original string. */
function foldWithMap(s: string): { folded: string; origin: number[] } {
  let folded = '';
  const origin: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (MARK.test(ch)) continue;
    const low = ch.toLowerCase();
    folded += low;
    for (let k = 0; k < low.length; k++) origin.push(i);
  }
  return { folded, origin };
}

export function matches(text: string, query: string): boolean {
  const q = foldCase(query.trim());
  if (!q) return true;
  const hay = foldCase(text);
  return q.split(/\s+/).every((word) => hay.includes(word));
}

export function wordCount(text: string): number {
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’"״׳-]*/gu)?.length ?? 0;
}

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const dayFmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const yearFmt = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

export function relativeTime(ts: number, now = Date.now()): string {
  const s = Math.round((now - ts) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return rtf.format(-m, 'minute');
  const h = Math.round(m / 60);
  if (h < 24) return rtf.format(-h, 'hour');
  const d = Math.round(h / 24);
  if (d < 7) return rtf.format(-d, 'day');
  const date = new Date(ts);
  return date.getFullYear() === new Date(now).getFullYear() ? dayFmt.format(date) : yearFmt.format(date);
}

/** A safe file name built from a note title. */
export function fileNameFor(title: string): string {
  const clean = title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  return (clean || 'note') + '.txt';
}
