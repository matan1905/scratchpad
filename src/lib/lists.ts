import { EditorSelection, type StateCommand } from '@codemirror/state';

// "- ", "* ", "• ", "1. ", "1) ", "[ ] ", "- [x] " with any leading indentation.
const MARKER = /^(\s*)(?:([-*•])(\s+)(\[[ xX]\]\s+)?|(\d+)([.)])(\s+)|(\[[ xX]\])(\s+))/;

export interface ListMarker {
  /** The full marker text, including indentation and trailing space. */
  text: string;
  /** The marker the next line should start with. */
  next: string;
}

export function parseMarker(line: string): ListMarker | null {
  const m = MARKER.exec(line);
  if (!m) return null;
  const [text, indent, bullet, bSpace, bBox, num, numSep, nSpace, box, boxSpace] = m;
  let next: string;
  if (bullet) next = indent + bullet + bSpace + (bBox ? '[ ] ' : '');
  else if (num) next = indent + String(Number(num) + 1) + numSep + nSpace;
  else next = indent + (box ? '[ ]' : '') + boxSpace;
  return { text, next };
}

/**
 * Enter inside a list item starts the next item; Enter on an empty item
 * ends the list. Plain text stays plain text: this only types the marker.
 */
export const continueList: StateCommand = ({ state, dispatch }) => {
  const sel = state.selection.main;
  if (state.selection.ranges.length > 1 || !sel.empty) return false;
  const line = state.doc.lineAt(sel.head);
  const marker = parseMarker(line.text);
  if (!marker || sel.head - line.from < marker.text.length) return false;

  if (!line.text.slice(marker.text.length).trim()) {
    // Empty item: remove the marker and stay on this line.
    dispatch(
      state.update({
        changes: { from: line.from, to: line.to },
        selection: EditorSelection.cursor(line.from),
        scrollIntoView: true,
        userEvent: 'delete',
      }),
    );
    return true;
  }

  const insert = '\n' + marker.next;
  dispatch(
    state.update({
      changes: { from: sel.head, to: sel.head, insert },
      selection: EditorSelection.cursor(sel.head + insert.length),
      scrollIntoView: true,
      userEvent: 'input',
    }),
  );
  return true;
};
