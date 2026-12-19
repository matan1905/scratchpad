import type { Note } from './db';

interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
}

class UI {
  switcherOpen = $state(false);
  settingsOpen = $state(false);
  /** On narrow screens the sidebar is a drawer that is shut by default. */
  drawerOpen = $state(false);
  narrow = $state(false);
  /** After jumping to a search result, the editor selects this text once. */
  reveal: { id: string; query: string } | null = $state(null);
  toast: Toast | null = $state(null);
  #toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const mq = window.matchMedia('(max-width: 760px)');
    this.narrow = mq.matches;
    mq.addEventListener('change', (e) => {
      this.narrow = e.matches;
      if (!e.matches) this.drawerOpen = false;
    });
  }

  notify(message: string, action?: Toast['action'], ms = 6000) {
    if (this.#toastTimer) clearTimeout(this.#toastTimer);
    this.toast = { id: Date.now(), message, action };
    this.#toastTimer = setTimeout(() => (this.toast = null), ms);
  }

  dismissToast() {
    if (this.#toastTimer) clearTimeout(this.#toastTimer);
    this.toast = null;
  }
}

export const ui = new UI();

export function downloadText(name: string, text: string, type = 'text/plain;charset=utf-8') {
  // A byte-order mark makes Windows editors read Hebrew as UTF-8.
  const blob = new Blob(['\ufeff', text], { type });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function backupJson(notes: Note[]): string {
  return JSON.stringify({ app: 'scratchpad', version: 1, exported: new Date().toISOString(), notes }, null, 2);
}
