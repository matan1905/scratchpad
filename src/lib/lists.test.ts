import { describe, expect, it } from 'vitest';
import { EditorState } from '@codemirror/state';
import { continueList, parseMarker } from './lists';

function enter(doc: string, at = doc.length) {
  let state = EditorState.create({ doc, selection: { anchor: at } });
  const handled = continueList({ state, dispatch: (tr) => (state = tr.state) });
  return { handled, doc: state.doc.toString(), head: state.selection.main.head };
}

describe('parseMarker', () => {
  it('knows the next marker', () => {
    expect(parseMarker('- a')?.next).toBe('- ');
    expect(parseMarker('  * a')?.next).toBe('  * ');
    expect(parseMarker('9. a')?.next).toBe('10. ');
    expect(parseMarker('2) a')?.next).toBe('3) ');
    expect(parseMarker('- [x] done')?.next).toBe('- [ ] ');
    expect(parseMarker('[x] done')?.next).toBe('[ ] ');
    expect(parseMarker('plain')).toBeNull();
    expect(parseMarker('-not a list')).toBeNull();
  });
});

describe('continueList', () => {
  it('continues a Hebrew bullet', () => {
    expect(enter('- חלב')).toMatchObject({ handled: true, doc: '- חלב\n- ' });
  });
  it('ends the list on an empty item', () => {
    expect(enter('- חלב\n- ')).toMatchObject({ handled: true, doc: '- חלב\n' });
  });
  it('leaves plain lines to the default Enter', () => {
    expect(enter('hello').handled).toBe(false);
  });
  it('does nothing with the caret inside the marker', () => {
    expect(enter('- a', 1).handled).toBe(false);
  });
});
