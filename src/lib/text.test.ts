import { describe, expect, it } from 'vitest';
import { detectDir, titleOf, bodyPreview, matchExcerpt, matches, wordCount, fileNameFor } from './text';

describe('detectDir', () => {
  it('reads Hebrew and English', () => {
    expect(detectDir('שלום עולם')).toBe('rtl');
    expect(detectDir('hello world')).toBe('ltr');
  });
  it('is null for lines without letters', () => {
    expect(detectDir('')).toBeNull();
    expect(detectDir('   ')).toBeNull();
    expect(detectDir('- ')).toBeNull();
    expect(detectDir('12:30 - 14:00')).toBeNull();
  });
  it('lets the dominant script win when a Hebrew line opens with English', () => {
    expect(detectDir('React זו ספרייה ממש טובה')).toBe('rtl');
    expect(detectDir('- 3 x חלב לקנות מחר')).toBe('rtl');
    expect(detectDir('- 3 x ביצים')).toBe('rtl');
    expect(detectDir('ok אז נדבר מחר')).toBe('rtl');
    expect(detectDir('see the דוח')).toBe('ltr');
    expect(detectDir('Meeting with דני tomorrow')).toBe('ltr');
  });
  it('breaks ties by the first word', () => {
    expect(detectDir('Zoom עם')).toBe('ltr');
    expect(detectDir('עם Zoom')).toBe('rtl');
  });
  it('treats Hebrew acronyms with gershayim as one word', () => {
    expect(detectDir('צה"ל and IDF')).toBe('ltr');
    expect(detectDir('צה״ל ומשרד הביטחון IDF')).toBe('rtl');
  });
});

describe('titleOf', () => {
  it('takes the first non-empty line without list markers', () => {
    expect(titleOf('\n\n  - קניות לשבת\nחלב')).toBe('קניות לשבת');
    expect(titleOf('# Ideas\nmore')).toBe('Ideas');
    expect(titleOf('   \n ')).toBe('');
  });
  it('truncates very long titles', () => {
    expect(titleOf('a'.repeat(200)).length).toBeLessThanOrEqual(81);
  });
});

describe('bodyPreview', () => {
  it('returns text after the title line, flattened', () => {
    expect(bodyPreview('Title\nline one\n\nline two')).toBe('line one line two');
    expect(bodyPreview('only title')).toBe('');
  });
});

describe('search', () => {
  it('ignores Hebrew vowel points and case', () => {
    expect(matches('שָׁלוֹם לכולם', 'שלום')).toBe(true);
    expect(matches('Hello World', 'world hello')).toBe(true);
    expect(matches('Hello', 'bye')).toBe(false);
  });
  it('maps excerpt offsets back through stripped marks', () => {
    const ex = matchExcerpt('אמרתי שָׁלוֹם לכולם', 'שלום');
    expect(ex?.match).toBe('שָׁלוֹם');
    expect(ex?.before).toBe('אמרתי ');
  });
});

it('counts words in both scripts', () => {
  expect(wordCount('שלום world, 3 things')).toBe(4);
});

it('builds safe file names', () => {
  expect(fileNameFor('a/b: c?')).toBe('a b c.txt');
  expect(fileNameFor('')).toBe('note.txt');
});
