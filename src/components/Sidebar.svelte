<script lang="ts">
  import Icon from './Icon.svelte';
  import { store } from '../lib/notes.svelte';
  import { ui } from '../lib/ui.svelte';
  import { bodyPreview, matchExcerpt, relativeTime, titleOf } from '../lib/text';
  import { clock } from '../lib/clock.svelte';

  let { onopen }: { onopen: () => void } = $props();

  let query = $state('');
  let cursor = $state(0);
  let input: HTMLInputElement;
  let listEl: HTMLElement;

  const results = $derived(store.search(query));

  $effect(() => {
    void query;
    cursor = 0;
  });

  function open(id: string) {
    if (query.trim()) ui.reveal = { id, query };
    store.open(id);
    if (ui.narrow) ui.drawerOpen = false;
    onopen();
  }

  function createFromQuery() {
    store.create(query.trim() + '\n');
    query = '';
    if (ui.narrow) ui.drawerOpen = false;
    onopen();
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = results.length;
      if (!n) return;
      cursor = (cursor + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      listEl.querySelectorAll('.item')[cursor]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[cursor]) open(results[cursor].id);
      else if (query.trim()) createFromQuery();
    } else if (e.key === 'Escape') {
      if (query) query = '';
      else onopen();
    }
  }

  export function focusSearch() {
    input?.focus();
    input?.select();
  }
</script>

<aside class="sidebar" class:drawer={ui.narrow}>
  <div class="head">
    <label class="search" class:has-query={query}>
      <Icon name="search" size={16} />
      <input
        bind:this={input}
        bind:value={query}
        onkeydown={onKey}
        type="search"
        placeholder="Search"
        dir="auto"
        spellcheck="false"
        autocomplete="off"
      />
    </label>
    <button class="icon-btn new" title="New note  ⌘N" aria-label="New note" onclick={() => { store.create(); if (ui.narrow) ui.drawerOpen = false; onopen(); }}>
      <Icon name="plus" />
    </button>
  </div>

  <nav class="list" bind:this={listEl} aria-label="Notes">
    {#each results as note, i (note.id)}
      {@const title = titleOf(note.text)}
      {@const hit = query.trim() ? matchExcerpt(note.text, query.trim().split(/\s+/)[0]) : null}
      <button
        class="item"
        class:active={note.id === store.activeId}
        class:cursor={query && i === cursor}
        onclick={() => open(note.id)}
        aria-current={note.id === store.activeId ? 'page' : undefined}
      >
        <span class="title" class:untitled={!title} dir="auto">{title || 'New note'}</span>
        {#if hit}
          <span class="preview" dir="auto">{hit.before}<mark>{hit.match}</mark>{hit.after}</span>
        {:else}
          {@const preview = bodyPreview(note.text)}
          {#if preview}<span class="preview" dir="auto">{preview}</span>{/if}
        {/if}
        <time datetime={new Date(note.updated).toISOString()}>{relativeTime(note.updated, clock.now)}</time>
      </button>
    {/each}
    {#if query.trim() && !results.length}
      <button class="item create" onclick={createFromQuery}>
        <Icon name="plus" size={16} />
        <span class="title" dir="auto">{query.trim()}</span>
      </button>
    {/if}
  </nav>
</aside>

<style>
  .sidebar {
    width: var(--sidebar-w);
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    background: var(--panel);
    border-inline-end: 1px solid var(--line);
    min-height: 0;
  }
  .sidebar.drawer {
    position: fixed;
    inset-block: 0;
    inset-inline-start: 0;
    z-index: 30;
    width: min(86vw, 340px);
    box-shadow: var(--shadow-lg);
    animation: slide-in 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
    padding-top: env(safe-area-inset-top);
  }
  @keyframes slide-in {
    from { transform: translateX(-100%); }
  }
  .head {
    display: flex;
    gap: 6px;
    align-items: center;
    padding: 10px 10px 8px;
  }
  .search {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 34px;
    padding: 0 10px;
    border-radius: 9px;
    background: var(--field);
    color: var(--muted);
    border: 1px solid transparent;
    transition: border-color 120ms, background 120ms;
  }
  .search:focus-within {
    border-color: var(--accent-line);
    background: var(--bg);
    color: var(--text);
  }
  .search input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    outline: none;
    color: var(--text);
    font: inherit;
    font-size: 14px;
  }
  .search input::placeholder { color: var(--faint); }
  .search input::-webkit-search-cancel-button { display: none; }

  .list {
    flex: 1;
    overflow-y: auto;
    padding: 2px 6px 16px;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .item {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-areas: 'title time' 'preview preview';
    column-gap: 10px;
    align-items: baseline;
    width: 100%;
    text-align: start;
    padding: 9px 10px;
    border-radius: 9px;
    border: 0;
    background: none;
    color: var(--text);
    cursor: pointer;
    font: inherit;
    transition: background 100ms;
  }
  .item:hover { background: var(--hover); }
  .item.cursor { background: var(--hover); box-shadow: inset 0 0 0 1px var(--accent-line); }
  .item.active { background: var(--active); }
  .item:focus-visible { outline: 2px solid var(--accent-line); outline-offset: -2px; }
  .title {
    grid-area: title;
    font-size: 14px;
    font-weight: 560;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: start;
  }
  .title.untitled { color: var(--faint); font-weight: 450; }
  time {
    grid-area: time;
    font-size: 11.5px;
    color: var(--faint);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .preview {
    grid-area: preview;
    margin-top: 2px;
    font-size: 13px;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: start;
  }
  mark {
    background: var(--mark);
    color: var(--text);
    border-radius: 3px;
    padding: 0 1px;
  }
  .create {
    display: flex;
    gap: 8px;
    align-items: center;
    color: var(--muted);
    border: 1px dashed var(--line);
  }
  .create:hover { color: var(--text); border-color: var(--accent-line); }
</style>
