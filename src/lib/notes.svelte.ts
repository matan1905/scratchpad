import { loadNotes, writeNotes, deleteNote, snapshotPending, clearPending, isNote, type Note } from './db';
import { matches } from './text';

export type { Note };

const ACTIVE_KEY = 'scratchpad:active';
const SAVE_DELAY = 300;

type Message = { type: 'put'; note: Note } | { type: 'delete'; id: string };

class NotesStore {
  notes: Note[] = $state([]);
  activeId: string | null = $state(null);
  ready = $state(false);
  /** Bumped when a note's text changes from outside the editor (another window, undo of a delete, import). */
  externalRevision = $state(0);

  active = $derived(this.notes.find((n) => n.id === this.activeId) ?? null);
  /** Most recently edited first, for the list layout. */
  byRecent = $derived([...this.notes].sort((a, b) => b.updated - a.updated));
  /** Stable creation order, for tabs, so they never jump while you type. */
  byCreated = $derived([...this.notes].sort((a, b) => a.created - b.created));

  #dirty = new Set<string>();
  #timer: ReturnType<typeof setTimeout> | null = null;
  #channel: BroadcastChannel | null = typeof BroadcastChannel === 'function' ? new BroadcastChannel('scratchpad') : null;

  async init() {
    const loaded = await loadNotes();
    this.notes = loaded;
    const saved = localStorage.getItem(ACTIVE_KEY);
    if (saved && loaded.some((n) => n.id === saved)) this.activeId = saved;
    else if (loaded.length) this.activeId = this.byRecent[0].id;
    else this.create();
    this.ready = true;

    this.#channel?.addEventListener('message', (e: MessageEvent<Message>) => this.#receive(e.data));
    const flushNow = () => {
      if (document.visibilityState === 'hidden') this.#flushOnExit();
    };
    document.addEventListener('visibilitychange', flushNow);
    window.addEventListener('pagehide', () => this.#flushOnExit());
    navigator.storage?.persist?.().catch(() => {});
  }

  get(id: string): Note | undefined {
    return this.notes.find((n) => n.id === id);
  }

  create(text = ''): Note {
    const now = Date.now();
    this.notes.push({ id: crypto.randomUUID(), text, created: now, updated: now });
    // Read it back through the proxy so callers mutate reactive state.
    const note = this.notes[this.notes.length - 1];
    if (text) this.#markDirty(note.id);
    this.open(note.id);
    return note;
  }

  open(id: string) {
    if (id === this.activeId) return;
    const prev = this.active;
    this.activeId = id;
    localStorage.setItem(ACTIVE_KEY, id);
    // Blank notes you walk away from are clutter: drop them quietly.
    if (prev && !prev.text.trim()) this.#removeNow(prev.id);
  }

  setText(id: string, text: string) {
    const note = this.get(id);
    if (!note || note.text === text) return;
    note.text = text;
    note.updated = Date.now();
    this.#markDirty(id);
  }

  /** Removes a note and returns it, so the caller can offer undo. */
  remove(id: string): Note | null {
    const note = this.get(id);
    if (!note) return null;
    const copy = { ...note };
    const order = this.activeId === id ? this.#neighbour(id) : null;
    this.#removeNow(id);
    if (this.activeId === id || !this.activeId) {
      if (order) this.open(order);
      else {
        this.activeId = null;
        this.create();
      }
    }
    return copy;
  }

  restore(note: Note) {
    if (this.get(note.id)) return;
    this.notes.push({ ...note });
    this.#markDirty(note.id);
    this.externalRevision++;
    // Opening it also drops the blank note that replaced it, if any.
    this.open(note.id);
  }

  /** Adds or replaces notes from a backup: the newer copy of each note wins. */
  importNotes(incoming: unknown[]): number {
    let changed = 0;
    for (const n of incoming) {
      if (!isNote(n)) continue;
      const cur = this.get(n.id);
      if (cur && cur.updated >= n.updated) continue;
      if (cur) Object.assign(cur, n);
      else this.notes.push({ ...n });
      this.#markDirty(n.id);
      changed++;
    }
    if (changed) this.externalRevision++;
    return changed;
  }

  search(query: string, list = this.byRecent): Note[] {
    return query.trim() ? list.filter((n) => matches(n.text, query)) : list;
  }

  /** Next or previous note in the order the current layout shows. */
  step(list: Note[], delta: number) {
    if (!list.length) return;
    const i = list.findIndex((n) => n.id === this.activeId);
    const next = list[(i + delta + list.length) % list.length];
    this.open(next.id);
  }

  #neighbour(id: string): string | null {
    const list = this.byRecent;
    const i = list.findIndex((n) => n.id === id);
    return (list[i + 1] ?? list[i - 1])?.id ?? null;
  }

  #removeNow(id: string) {
    const i = this.notes.findIndex((n) => n.id === id);
    if (i < 0) return;
    this.notes.splice(i, 1);
    this.#dirty.delete(id);
    clearPending([id]);
    deleteNote(id).catch(console.error);
    this.#post({ type: 'delete', id });
  }

  #markDirty(id: string) {
    this.#dirty.add(id);
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.flush(), SAVE_DELAY);
  }

  #takeDirty(): Note[] {
    const out: Note[] = [];
    for (const id of this.#dirty) {
      const n = this.get(id);
      if (n) out.push($state.snapshot(n));
    }
    this.#dirty.clear();
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
    return out;
  }

  async flush() {
    const batch = this.#takeDirty();
    if (!batch.length) return;
    for (const note of batch) this.#post({ type: 'put', note });
    try {
      await writeNotes(batch);
    } catch (e) {
      console.error('Saving failed, keeping a local copy', e);
      snapshotPending(batch);
    }
  }

  #flushOnExit() {
    const batch = this.#takeDirty();
    if (!batch.length) return;
    // localStorage is synchronous, so this copy survives even if the tab dies mid-write.
    snapshotPending(batch);
    for (const note of batch) this.#post({ type: 'put', note });
    writeNotes(batch)
      .then(() => clearPending(batch.map((n) => n.id)))
      .catch(console.error);
  }

  #post(msg: Message) {
    this.#channel?.postMessage(msg);
  }

  #receive(msg: Message) {
    if (msg.type === 'delete') {
      const i = this.notes.findIndex((n) => n.id === msg.id);
      if (i < 0) return;
      this.notes.splice(i, 1);
      this.#dirty.delete(msg.id);
      if (this.activeId === msg.id) {
        const next = this.byRecent[0];
        if (next) this.activeId = next.id;
        else {
          this.activeId = null;
          this.create();
        }
      }
      return;
    }
    const n = msg.note;
    const cur = this.get(n.id);
    if (cur && cur.updated >= n.updated) return;
    if (cur) {
      cur.text = n.text;
      cur.updated = n.updated;
    } else this.notes.push(n);
    // The sender already wrote it to IndexedDB.
    this.#dirty.delete(n.id);
    this.externalRevision++;
  }
}

export const store = new NotesStore();
