# Scratchpad

Notes that keep themselves. Open it, type, close it. Everything is still there next time, offline included. Hebrew and English mix naturally, line by line.

Live: https://matan1905.github.io/scratchpad/ (install it from the browser to get an app window).

## What it does

- **Nothing to save.** Every keystroke is written to IndexedDB within a fraction of a second. When the page is hidden or closed, any unsaved edits are also copied to localStorage synchronously, so even a mid-write crash loses nothing. The app asks the browser for persistent storage so notes aren't evicted.
- **Hebrew done right.** Each line picks its own direction from the words in it (a Hebrew sentence that starts with an English term stays RTL). Blank and number-only lines follow the line above, so Enter after Hebrew keeps the caret on the right. The caret and selection move by each line's real direction.
- **Two layouts.** A searchable list sorted by last edit, or tabs in creation order. Switch in settings.
- **Find anything.** Search ignores case and Hebrew vowel points. `⌘K` opens a quick switcher from anywhere; if nothing matches, Enter creates a note with that text.
- **Plain text.** No formatting. Enter continues `-`, `*`, `1.` and `[ ]` lists, and Enter on an empty item ends the list.
- **Small comforts.** Notes are titled by their first line. Blank notes vanish when you leave them. Deleting shows Undo. Copy or download a note as `.txt`. Back up and restore all notes as JSON. Light and dark themes, three fonts, adjustable size and width. Open windows stay in sync.

Upgrading from the old tab-based version imports its notes automatically and leaves the old data untouched.

## Dev

```bash
pnpm install
pnpm dev
pnpm test
pnpm build   # outputs dist/
```

Built with Svelte 5, CodeMirror 6 and vite-plugin-pwa. Pushes to `main` deploy to GitHub Pages via `.github/workflows/deploy.yml`.

The base path (`/scratchpad/`) and origin must stay the same, or notes stored in users' browsers would be left behind.
