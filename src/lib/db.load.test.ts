import 'fake-indexeddb/auto';
import { beforeAll, expect, it } from 'vitest';

beforeAll(() => {
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
});

it('migrates old tabs once, replays pending edits, and persists both', async () => {
  const { set } = await import('idb-keyval');
  const db = await import('./db');
  await set('scratchpad-state-v1', { tabs: [{ id: 'old', kind: 'scratch', title: 'calm-fox', content: 'ישן' }] });
  await db.writeNotes([{ id: 'n1', text: 'saved', created: 1, updated: 1 }]);
  db.snapshotPending([{ id: 'n1', text: 'newer, never reached idb', created: 1, updated: 2 }]);

  const first = await db.loadNotes();
  const byId = Object.fromEntries(first.map((n) => [n.id, n.text]));
  expect(byId).toEqual({ n1: 'newer, never reached idb', old: 'ישן' });
  expect(localStorage.getItem('scratchpad:pending')).toBeNull();

  // Deleting the migrated note must not bring it back on the next load.
  await db.deleteNote('old');
  const second = await db.loadNotes();
  expect(second.map((n) => n.text)).toEqual(['newer, never reached idb']);
});

it('ignores a stale pending copy', async () => {
  const db = await import('./db');
  await db.writeNotes([{ id: 'n2', text: 'current', created: 1, updated: 10 }]);
  db.snapshotPending([{ id: 'n2', text: 'stale', created: 1, updated: 5 }]);
  const notes = await db.loadNotes();
  expect(notes.find((n) => n.id === 'n2')?.text).toBe('current');
});
