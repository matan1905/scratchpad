<script lang="ts">
  import { onMount } from 'svelte';
  import { Compartment, EditorSelection, EditorState, type Extension, type StateEffect } from '@codemirror/state';
  import { EditorView, keymap, placeholder } from '@codemirror/view';
  import { defaultKeymap, history, historyKeymap, indentLess, indentMore } from '@codemirror/commands';
  import { bidiLines, fallbackDir } from '../lib/bidi';
  import { continueList } from '../lib/lists';
  import { detectDir, findMatch, type Dir } from '../lib/text';
  import { store, type Note } from '../lib/notes.svelte';
  import { settings } from '../lib/settings.svelte';
  import { ui } from '../lib/ui.svelte';

  let host: HTMLDivElement;
  let view: EditorView | null = null;
  let currentId: string | null = null;
  /** Each note keeps its own undo history and caret for this session. */
  const states = new Map<string, EditorState>();
  let applyingExternal = false;

  const spell = new Compartment();
  const dirFallback = new Compartment();
  const hint = new Compartment();

  function spellAttrs(on: boolean) {
    return EditorView.contentAttributes.of({
      spellcheck: on ? 'true' : 'false',
      autocorrect: on ? 'on' : 'off',
      autocapitalize: on ? 'sentences' : 'off',
      'aria-label': 'Note',
    });
  }

  function hintFor(dir: Dir) {
    return placeholder(dir === 'rtl' ? 'כתבו משהו…' : 'Write something…');
  }

  function configFor(): StateEffect<unknown>[] {
    return [
      spell.reconfigure(spellAttrs(settings.spellcheck)),
      dirFallback.reconfigure(fallbackDir.of(settings.lastDir)),
      hint.reconfigure(hintFor(settings.lastDir)),
    ];
  }

  const extensions: Extension[] = [
    history(),
    EditorView.lineWrapping,
    bidiLines,
    keymap.of([
      { key: 'Enter', run: continueList },
      { key: 'Tab', run: indentMore },
      { key: 'Shift-Tab', run: indentLess },
      ...defaultKeymap,
      ...historyKeymap,
    ]),
    spell.of(spellAttrs(settings.spellcheck)),
    dirFallback.of(fallbackDir.of(settings.lastDir)),
    hint.of(hintFor(settings.lastDir)),
    EditorView.updateListener.of((u) => {
      if (!u.docChanged || applyingExternal || !currentId) return;
      store.setText(currentId, u.state.doc.toString());
      const d = detectDir(u.state.doc.lineAt(u.state.selection.main.head).text);
      if (d && d !== settings.lastDir) settings.lastDir = d;
    }),
  ];

  function freshState(note: Note): EditorState {
    return EditorState.create({
      doc: note.text,
      selection: EditorSelection.cursor(note.text.length),
      extensions,
    });
  }

  /** The cached state for a note, brought up to date if its text changed elsewhere. */
  function stateFor(note: Note): EditorState {
    const cached = states.get(note.id);
    if (!cached) return freshState(note);
    if (cached.doc.toString() === note.text) return cached;
    const head = Math.min(cached.selection.main.head, note.text.length);
    return cached.update({
      changes: { from: 0, to: cached.doc.length, insert: note.text },
      selection: EditorSelection.cursor(head),
    }).state;
  }

  function show(note: Note) {
    if (!view) return;
    if (currentId) states.set(currentId, view.state);
    currentId = note.id;
    view.setState(stateFor(note));
    view.dispatch({
      effects: [
        ...configFor(),
        EditorView.scrollIntoView(view.state.selection.main.head, { y: 'center' }),
      ],
    });
    if (matchMedia('(pointer: fine)').matches || !note.text) view.focus();
  }

  onMount(() => {
    view = new EditorView({ parent: host });
    if (import.meta.env.DEV) (window as unknown as { __view: EditorView }).__view = view;
    return () => {
      view?.destroy();
      view = null;
    };
  });

  // Switch notes.
  $effect(() => {
    const note = store.active;
    if (!view || !note) return;
    if (note.id !== currentId) show(note);
  });

  // Forget states of notes that no longer exist.
  $effect(() => {
    const ids = new Set(store.notes.map((n) => n.id));
    for (const id of states.keys()) if (!ids.has(id)) states.delete(id);
  });

  // Text changed outside this editor: another window, an import, an undo.
  $effect(() => {
    void store.externalRevision;
    const note = store.active;
    if (!view || !note || note.id !== currentId) return;
    const doc = view.state.doc.toString();
    if (doc === note.text) return;
    applyingExternal = true;
    view.dispatch({
      changes: { from: 0, to: doc.length, insert: note.text },
      selection: EditorSelection.cursor(Math.min(view.state.selection.main.head, note.text.length)),
    });
    applyingExternal = false;
  });

  // Live settings.
  $effect(() => {
    const effects = configFor();
    view?.dispatch({ effects });
  });

  // Select a search hit once after jumping to it.
  $effect(() => {
    const r = ui.reveal;
    if (!view || !r || r.id !== currentId) return;
    ui.reveal = null;
    const words = r.query.trim().split(/\s+/);
    const hit = findMatch(view.state.doc.toString(), words[0] ?? '');
    if (!hit) return;
    const { from, to } = hit;
    view.dispatch({
      selection: EditorSelection.range(from, to),
      effects: EditorView.scrollIntoView(from, { y: 'center' }),
    });
  });

  export function focus() {
    view?.focus();
  }
</script>

<div class="editor" bind:this={host}></div>

<style>
  .editor {
    flex: 1;
    min-height: 0;
    display: flex;
  }
  .editor :global(.cm-editor) {
    flex: 1;
    min-width: 0;
    height: 100%;
    background: transparent;
    color: var(--text);
    font-family: var(--editor-font);
    font-size: var(--editor-size);
  }
  .editor :global(.cm-editor.cm-focused) {
    outline: none;
  }
  .editor :global(.cm-scroller) {
    font-family: inherit;
    line-height: 1.7;
    overflow: auto;
    scrollbar-gutter: stable;
  }
  .editor :global(.cm-content) {
    box-sizing: border-box;
    width: 100%;
    min-height: 100%;
    /* Full-width content centred with padding, so a click in the margins still lands in the text. */
    padding: var(--pad-top) max(var(--pad-x), calc((100% - var(--column)) / 2)) 40vh;
    caret-color: var(--accent);
  }
  .editor :global(.cm-line) {
    padding: 0;
    text-align: start;
  }
  .editor :global(.cm-placeholder) {
    color: var(--faint);
  }
  .editor :global(::selection) {
    background: var(--selection);
  }
</style>
