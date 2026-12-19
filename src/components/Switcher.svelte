<script lang="ts">
  import Icon from './Icon.svelte';
  import { store } from '../lib/notes.svelte';
  import { ui } from '../lib/ui.svelte';
  import { bodyPreview, matchExcerpt, relativeTime, titleOf } from '../lib/text';
  import { clock } from '../lib/clock.svelte';

  let { onopen }: { onopen: () => void } = $props();

  let query = $state('');
  let cursor = $state(0);
  let listEl: HTMLElement | undefined = $state();

  const results = $derived(store.search(query).slice(0, 60));
  const canCreate = $derived(!!query.trim() && !results.length);

  $effect(() => {
    void query;
    cursor = 0;
  });
  $effect(() => {
    if (!ui.switcherOpen) query = '';
  });

  function close() {
    ui.switcherOpen = false;
    onopen();
  }

  function choose(i: number) {
    const note = results[i];
    if (note) {
      if (query.trim()) ui.reveal = { id: note.id, query };
      store.open(note.id);
    } else if (canCreate) {
      store.create(query.trim() + '\n');
    }
    close();
  }

  function onKey(e: KeyboardEvent) {
    const n = results.length;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) {
      e.preventDefault();
      cursor = (cursor + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      listEl?.children[cursor]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(cursor);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  }

  function autofocus(node: HTMLInputElement) {
    node.focus();
  }
</script>

{#if ui.switcherOpen}
  <div class="scrim" onpointerdown={close} role="presentation"></div>
  <div class="panel" role="dialog" aria-label="Find a note">
    <label class="field">
      <Icon name="search" />
      <input use:autofocus bind:value={query} onkeydown={onKey} placeholder="Find or create a note" dir="auto" spellcheck="false" autocomplete="off" />
    </label>
    {#if results.length}
      <div class="results" bind:this={listEl} role="listbox">
        {#each results as note, i (note.id)}
          {@const title = titleOf(note.text)}
          {@const hit = query.trim() ? matchExcerpt(note.text, query.trim().split(/\s+/)[0]) : null}
          <button class="result" class:sel={i === cursor} role="option" aria-selected={i === cursor}
            onpointermove={() => (cursor = i)} onclick={() => choose(i)}>
            <span class="title" class:untitled={!title} dir="auto">{title || 'New note'}</span>
            <time>{relativeTime(note.updated, clock.now)}</time>
            {#if hit}
              <span class="preview" dir="auto">{hit.before}<mark>{hit.match}</mark>{hit.after}</span>
            {:else if bodyPreview(note.text)}
              <span class="preview" dir="auto">{bodyPreview(note.text)}</span>
            {/if}
          </button>
        {/each}
      </div>
    {:else if canCreate}
      <div class="results">
        <button class="result sel create" onclick={() => choose(0)}>
          <Icon name="plus" size={16} />
          <span class="title" dir="auto">{query.trim()}</span>
        </button>
      </div>
    {/if}
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 50;
    background: var(--scrim);
    animation: fade 120ms ease-out;
  }
  @keyframes fade { from { opacity: 0; } }
  .panel {
    position: fixed;
    z-index: 51;
    top: max(12vh, 24px);
    left: 50%;
    translate: -50% 0;
    width: min(620px, calc(100vw - 24px));
    max-height: min(70vh, 560px);
    display: flex;
    flex-direction: column;
    border-radius: 16px;
    background: var(--popover);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-lg);
    overflow: hidden;
    animation: rise 150ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  @keyframes rise { from { opacity: 0; transform: translateY(-6px) scale(0.985); } }
  .field {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 16px;
    height: 56px;
    color: var(--muted);
    border-bottom: 1px solid var(--line);
    flex-shrink: 0;
  }
  .field input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: none;
    background: none;
    color: var(--text);
    font: inherit;
    font-size: 17px;
  }
  .field input::placeholder { color: var(--faint); }
  .results { overflow-y: auto; padding: 6px; }
  .result {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-areas: 'title time' 'preview preview';
    column-gap: 12px;
    align-items: baseline;
    width: 100%;
    padding: 10px 12px;
    border: 0;
    border-radius: 10px;
    background: none;
    color: var(--text);
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  .result.sel { background: var(--active); }
  .title {
    grid-area: title;
    font-size: 14.5px;
    font-weight: 560;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: start;
  }
  .title.untitled { color: var(--faint); font-weight: 450; }
  time { grid-area: time; font-size: 12px; color: var(--faint); white-space: nowrap; }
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
  mark { background: var(--mark); color: var(--text); border-radius: 3px; padding: 0 1px; }
  .create {
    display: flex;
    gap: 10px;
    align-items: center;
    color: var(--muted);
  }
  .create .title { flex: 1; color: var(--text); }
</style>
