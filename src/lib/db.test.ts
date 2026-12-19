import { describe, expect, it } from 'vitest';
import { convertLegacy } from './db';

describe('convertLegacy', () => {
  it('keeps content, drops empty tabs and generated names, keeps real names', () => {
    const notes = convertLegacy(
      {
        tabs: [
          { id: 'a', kind: 'scratch', title: 'swift-fox', content: 'רשימת קניות\nחלב' },
          { id: 'b', kind: 'scratch', title: 'quiet-owl', content: '   ' },
          { id: 'c', kind: 'scratch', title: 'Ideas', content: 'first idea' },
          { id: 'd', kind: 'file', title: 'todo.md', filename: 'todo.md', content: '- x' },
          { id: 'e', kind: 'scratch', title: 'Same', content: 'Same\nbody' },
        ],
      },
      10_000,
    );
    expect(notes.map((n) => [n.id, n.text])).toEqual([
      ['a', 'רשימת קניות\nחלב'],
      ['c', 'Ideas\n\nfirst idea'],
      ['d', 'todo.md\n\n- x'],
      ['e', 'Same\nbody'],
    ]);
    // Earlier tabs are older.
    expect(notes[0].updated).toBeLessThan(notes[1].updated);
  });
  it('tolerates missing or broken state', () => {
    expect(convertLegacy(undefined)).toEqual([]);
    expect(convertLegacy({ tabs: 'nope' as never })).toEqual([]);
  });
});
