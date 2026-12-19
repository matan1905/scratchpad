<script lang="ts">
  import { onMount } from 'svelte';
  import Editor from './components/Editor.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import Tabs from './components/Tabs.svelte';
  import NoteActions from './components/NoteActions.svelte';
  import Switcher from './components/Switcher.svelte';
  import Toast from './components/Toast.svelte';
  import Icon from './components/Icon.svelte';
  import { store } from './lib/notes.svelte';
  import { settings } from './lib/settings.svelte';
  import { ui } from './lib/ui.svelte';
  import { relativeTime, titleOf, wordCount } from './lib/text';
  import { clock } from './lib/clock.svelte';

  let editor: Editor | undefined = $state();
  let sidebar: Sidebar | undefined = $state();

  const list = $derived(settings.layout === 'list');
  const sidebarVisible = $derived(list && (ui.narrow ? ui.drawerOpen : settings.sidebarOpen));
  const words = $derived(store.active ? wordCount(store.active.text) : 0);

  onMount(() => {
    store.init();
  });

  $effect(() => {
    const title = store.active ? titleOf(store.active.text) : '';
    document.title = title ? `${title} · Scratchpad` : 'Scratchpad';
  });

  function focusEditor() {
    queueMicrotask(() => editor?.focus());
  }

  function deleteNote(id: string) {
    const note = store.remove(id);
    if (note?.text.trim()) {
      ui.notify('Note deleted', { label: 'Undo', run: () => store.restore(note) });
    }
  }

  function toggleSidebar() {
    if (ui.narrow) ui.drawerOpen = !ui.drawerOpen;
    else settings.sidebarOpen = !settings.sidebarOpen;
  }

  function onKey(e: KeyboardEvent) {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'n' && !e.shiftKey) {
      e.preventDefault();
      store.create();
      focusEditor();
    } else if (key === 'k' || (key === 'p' && !e.shiftKey)) {
      e.preventDefault();
      ui.switcherOpen = !ui.switcherOpen;
    } else if (key === 'f' && e.shiftKey && list) {
      e.preventDefault();
      if (ui.narrow) ui.drawerOpen = true;
      else settings.sidebarOpen = true;
      queueMicrotask(() => sidebar?.focusSearch());
    } else if (key === '\\') {
      e.preventDefault();
      if (list) toggleSidebar();
    } else if (key === 's') {
      // Everything already saves itself; this just reassures the reflex.
      e.preventDefault();
      store.flush().then(() => ui.notify('Saved', undefined, 1200));
    }
  }
</script>

<svelte:window onkeydowncapture={onKey} />

{#if store.ready}
  <div class="app" class:tabs={!list}>
    {#if sidebarVisible}
      <Sidebar bind:this={sidebar} onopen={focusEditor} />
      {#if ui.narrow}
        <div class="scrim" role="presentation" onpointerdown={() => (ui.drawerOpen = false)}></div>
      {/if}
    {/if}

    <main>
      {#if list}
        <header class="bar">
          <button class="icon-btn" class:on={sidebarVisible && !ui.narrow} title="Notes  ⌘\" aria-label="Toggle notes list"
            aria-expanded={sidebarVisible} onclick={toggleSidebar}>
            <Icon name="sidebar" />
          </button>
          {#if !sidebarVisible || ui.narrow}
            <button class="icon-btn" title="New note  ⌘N" aria-label="New note" onclick={() => { store.create(); focusEditor(); }}>
              <Icon name="plus" />
            </button>
          {/if}
          <div class="meta">
            {#if store.active?.text.trim()}
              <span>{relativeTime(store.active.updated, clock.now)}</span>
              <span class="dot">·</span>
              <span>{words} {words === 1 ? 'word' : 'words'}</span>
            {/if}
          </div>
          <NoteActions ondelete={deleteNote} />
        </header>
      {:else}
        <Tabs ondelete={deleteNote}>
          {#snippet end()}
            <NoteActions ondelete={deleteNote} showDelete={false} showSearch />
          {/snippet}
        </Tabs>
      {/if}
      <Editor bind:this={editor} />
    </main>
  </div>
  <Switcher onopen={focusEditor} />
  <Toast />
{/if}

<style>
  .app {
    display: flex;
    height: 100%;
    min-height: 0;
  }
  main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    background: var(--bg);
  }
  .bar {
    position: relative;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 2px;
    height: var(--bar-h);
    padding: 0 8px;
    flex-shrink: 0;
  }
  .meta {
    flex: 1;
    min-width: 0;
    display: flex;
    justify-content: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--faint);
    white-space: nowrap;
    overflow: hidden;
    font-variant-numeric: tabular-nums;
  }
  .on { color: var(--text); }
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 29;
    background: var(--scrim);
    animation: fade 150ms ease-out;
  }
  @keyframes fade { from { opacity: 0; } }
</style>
