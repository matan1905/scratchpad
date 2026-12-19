<script lang="ts">
  import Icon from './Icon.svelte';
  import { store } from '../lib/notes.svelte';
  import { titleOf } from '../lib/text';
  import type { Snippet } from 'svelte';

  let { ondelete, end }: { ondelete: (id: string) => void; end: Snippet } = $props();

  let strip: HTMLElement;

  // Keep the active tab in view.
  $effect(() => {
    const id = store.activeId;
    if (!strip || !id) return;
    queueMicrotask(() =>
      strip.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }),
    );
  });

  function onWheel(e: WheelEvent) {
    // A vertical wheel scrolls the strip sideways.
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      strip.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }
</script>

<header class="tabbar">
  <div class="strip" bind:this={strip} onwheel={onWheel} role="tablist" tabindex="-1" aria-label="Notes"
    ondblclick={(e) => { if (e.target === strip) store.create(); }}>
    {#each store.byCreated as note (note.id)}
      {@const title = titleOf(note.text)}
      <div
        class="tab"
        class:active={note.id === store.activeId}
        data-id={note.id}
        role="tab"
        tabindex="0"
        aria-selected={note.id === store.activeId}
        onclick={() => store.open(note.id)}
        onauxclick={(e) => { if (e.button === 1) { e.preventDefault(); ondelete(note.id); } }}
        onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); store.open(note.id); } }}
      >
        <span class="title" class:untitled={!title} dir="auto">{title || 'New note'}</span>
        <button class="close" aria-label="Delete note" title="Delete note"
          onclick={(e) => { e.stopPropagation(); ondelete(note.id); }}>
          <Icon name="close" size={13} />
        </button>
      </div>
    {/each}
    <button class="icon-btn add" title="New note  ⌘N" aria-label="New note" onclick={() => store.create()}>
      <Icon name="plus" size={17} />
    </button>
  </div>
  <div class="end">{@render end()}</div>
</header>

<style>
  .tabbar {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 6px;
    height: var(--bar-h);
    padding: 0 8px;
    border-bottom: 1px solid var(--line);
    background: var(--panel);
    flex-shrink: 0;
  }
  .strip {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 2px;
    overflow-x: auto;
    scrollbar-width: none;
    height: 100%;
    mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
  }
  .strip::-webkit-scrollbar { display: none; }
  .tab {
    position: relative;
    display: flex;
    align-items: center;
    gap: 2px;
    height: 32px;
    min-width: 72px;
    max-width: 200px;
    padding: 0 4px 0 12px;
    border-radius: 8px;
    color: var(--muted);
    font-size: 13.5px;
    cursor: pointer;
    flex-shrink: 0;
    user-select: none;
    transition: background 100ms, color 100ms;
  }
  .tab:hover { background: var(--hover); color: var(--text); }
  .tab.active {
    background: var(--bg);
    color: var(--text);
    box-shadow: 0 0 0 1px var(--line), var(--shadow-sm);
  }
  .tab:focus-visible { outline: 2px solid var(--accent-line); outline-offset: -2px; }
  .title {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-align: start;
  }
  .title.untitled { color: var(--faint); }
  .close {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border: 0;
    border-radius: 6px;
    background: none;
    color: inherit;
    cursor: pointer;
    opacity: 0;
    transition: opacity 100ms, background 100ms;
  }
  .tab:hover .close, .tab.active .close, .close:focus-visible { opacity: 0.55; }
  .close:hover { opacity: 1 !important; background: var(--danger-bg); color: var(--danger); }
  @media (hover: none) {
    .tab.active .close { opacity: 0.55; }
  }
  .add { flex-shrink: 0; margin-inline-start: 2px; }
  .end { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
</style>
