import { createStore, get, setMany, del, values, type UseStore } from 'idb-keyval';

export interface Note {
  id: string;
  text: string;
  created: number;
  updated: number;
}

const PENDING_KEY = 'scratchpad:pending';
const MIGRATED_KEY = 'scratchpad:migrated-v1';

let store: UseStore | null = null;
function db(): UseStore {
  store ??= createStore('scratchpad', 'notes');
  return store;
}

export function isNote(v: unknown): v is Note {
  const n = v as Note;
  return (
    !!n &&
    typeof n.id === 'string' &&
    typeof n.text === 'string' &&
    typeof n.created === 'number' &&
    typeof n.updated === 'number'
  );
}

/**
 * Loads every note. Also replays any edits that were snapshotted to
 * localStorage while the page was closing but never reached IndexedDB,
 * and imports notes from the old tab-based version once.
 */
export async function loadNotes(): Promise<Note[]> {
  const byId = new Map<string, Note>();
  for (const v of await values(db())) if (isNote(v)) byId.set(v.id, v);

  const recovered: Note[] = [];
  for (const n of readPending()) {
    const cur = byId.get(n.id);
    if (!cur || n.updated > cur.updated) {
      byId.set(n.id, n);
      recovered.push(n);
    }
  }

  if (!localStorage.getItem(MIGRATED_KEY)) {
    for (const n of await readLegacy()) {
      if (!byId.has(n.id)) {
        byId.set(n.id, n);
        recovered.push(n);
      }
    }
  }

  if (recovered.length) await writeNotes(recovered);
  localStorage.removeItem(PENDING_KEY);
  localStorage.setItem(MIGRATED_KEY, '1');
  return [...byId.values()];
}

export async function writeNotes(notes: Note[]): Promise<void> {
  if (!notes.length) return;
  await setMany(
    notes.map((n) => [n.id, { id: n.id, text: n.text, created: n.created, updated: n.updated }]),
    db(),
  );
}

export async function deleteNote(id: string): Promise<void> {
  await del(id, db());
}

/**
 * Synchronous last-chance copy of unsaved notes, for when the page is being
 * hidden or closed and an IndexedDB transaction might not finish in time.
 */
export function snapshotPending(notes: Note[]): void {
  if (!notes.length) return;
  try {
    const prev = readPending().filter((p) => !notes.some((n) => n.id === p.id));
    localStorage.setItem(PENDING_KEY, JSON.stringify([...prev, ...notes]));
  } catch {
    // Quota exceeded: IndexedDB is still the primary copy.
  }
}

export function clearPending(ids: string[]): void {
  const rest = readPending().filter((p) => !ids.includes(p.id));
  if (rest.length) localStorage.setItem(PENDING_KEY, JSON.stringify(rest));
  else localStorage.removeItem(PENDING_KEY);
}

function readPending(): Note[] {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter(isNote) : [];
  } catch {
    return [];
  }
}

interface LegacyTab {
  id?: string;
  kind?: 'scratch' | 'file';
  title?: string;
  content?: string;
  filename?: string;
}

/** Generated names from the old version looked like "swift-fox". */
const GENERATED_NAME = /^[a-z]+-[a-z]+$/;

/** Converts the old version's tabs (stored under one idb-keyval key) into notes. */
export function convertLegacy(state: { tabs?: LegacyTab[] } | undefined, now = Date.now()): Note[] {
  const tabs = Array.isArray(state?.tabs) ? state.tabs : [];
  const out: Note[] = [];
  tabs.forEach((t, i) => {
    const content = typeof t.content === 'string' ? t.content : '';
    const name = (t.filename ?? t.title ?? '').trim();
    const firstLine = content.trimStart().split('\n', 1)[0]?.trim() ?? '';
    const keepName = name && !(t.kind !== 'file' && GENERATED_NAME.test(name)) && firstLine !== name;
    const text = keepName ? (content.trim() ? `${name}\n\n${content}` : '') : content;
    if (!text.trim()) return;
    // Keep the old tab order: earlier tabs read as older.
    const ts = now - (tabs.length - i) * 1000;
    out.push({ id: t.id || crypto.randomUUID(), text, created: ts, updated: ts });
  });
  return out;
}

async function readLegacy(): Promise<Note[]> {
  try {
    // The old version used idb-keyval's default store.
    return convertLegacy(await get('scratchpad-state-v1'));
  } catch {
    return [];
  }
}
