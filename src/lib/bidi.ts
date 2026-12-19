import { Facet, RangeSetBuilder, type Text } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { detectDir, type Dir } from './text';

/** Direction for lines with no letters when nothing above or below decides it. */
export const fallbackDir = Facet.define<Dir, Dir>({ combine: (v) => v[0] ?? 'ltr' });

const LOOK = 200;

const deco: Record<Dir, Decoration> = {
  rtl: Decoration.line({ attributes: { dir: 'rtl' }, class: 'is-rtl' }),
  ltr: Decoration.line({ attributes: { dir: 'ltr' } }),
};

/**
 * Direction of line `n`: its own letters decide; a line without letters
 * (blank, a number, a bare "- ") follows the nearest line above that has
 * them, so pressing Enter after Hebrew keeps the caret on the right.
 */
export function lineDirAt(doc: Text, n: number, fallback: Dir): Dir {
  const own = detectDir(doc.line(n).text);
  if (own) return own;
  for (let i = n - 1; i >= Math.max(1, n - LOOK); i--) {
    const d = detectDir(doc.line(i).text);
    if (d) return d;
  }
  for (let i = n + 1; i <= Math.min(doc.lines, n + LOOK); i++) {
    const d = detectDir(doc.line(i).text);
    if (d) return d;
  }
  return fallback;
}

function build(view: EditorView): DecorationSet {
  const { doc } = view.state;
  const fallback = view.state.facet(fallbackDir);
  const b = new RangeSetBuilder<Decoration>();
  for (const { from, to } of view.visibleRanges) {
    let n = doc.lineAt(from).number;
    const last = doc.lineAt(to).number;
    let prev: Dir | null = null;
    for (; n <= last; n++) {
      const line = doc.line(n);
      // A letterless line resolves the same way the line before it did.
      const dir: Dir = detectDir(line.text) ?? prev ?? lineDirAt(doc, n, fallback);
      b.add(line.from, line.from, deco[dir]);
      prev = dir;
    }
  }
  return b.finish();
}

/**
 * Per-line direction for mixed Hebrew/English prose. Pairs with
 * EditorView.perLineTextDirection so CodeMirror moves the caret and
 * selection by each line's real direction instead of assuming LTR.
 */
export const bidiLines = [
  EditorView.perLineTextDirection.of(true),
  ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = build(view);
      }
      update(u: ViewUpdate) {
        if (u.docChanged || u.viewportChanged || u.startState.facet(fallbackDir) !== u.state.facet(fallbackDir)) {
          this.decorations = build(u.view);
        }
      }
    },
    { decorations: (v) => v.decorations },
  ),
];
