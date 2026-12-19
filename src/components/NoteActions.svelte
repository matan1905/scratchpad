<script lang="ts">
  import Icon from './Icon.svelte';
  import SettingsMenu from './SettingsMenu.svelte';
  import { store } from '../lib/notes.svelte';
  import { downloadText, ui } from '../lib/ui.svelte';
  import { fileNameFor, titleOf } from '../lib/text';

  let { ondelete, showDelete = true, showSearch = false }: {
    ondelete: (id: string) => void;
    showDelete?: boolean;
    showSearch?: boolean;
  } = $props();

  let copied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout>;
  const empty = $derived(!store.active?.text.trim());

  async function copy() {
    const note = store.active;
    if (!note) return;
    try {
      await navigator.clipboard.writeText(note.text);
      copied = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => (copied = false), 1400);
    } catch {
      ui.notify('Copy was blocked by the browser');
    }
  }

  function download() {
    const note = store.active;
    if (note) downloadText(fileNameFor(titleOf(note.text)), note.text);
  }
</script>

<div class="actions">
  {#if showSearch}
    <button class="icon-btn" title="Find a note  ⌘K" aria-label="Find a note" onclick={() => (ui.switcherOpen = true)}>
      <Icon name="search" />
    </button>
  {/if}
  <button class="icon-btn" class:done={copied} title="Copy note" aria-label="Copy note" disabled={empty} onclick={copy}>
    <Icon name={copied ? 'check' : 'copy'} />
  </button>
  <button class="icon-btn" title="Download as .txt" aria-label="Download note" disabled={empty} onclick={download}>
    <Icon name="download" />
  </button>
  {#if showDelete}
    <button class="icon-btn danger" title="Delete note" aria-label="Delete note" disabled={empty}
      onclick={() => store.activeId && ondelete(store.activeId)}>
      <Icon name="trash" />
    </button>
  {/if}
  <SettingsMenu />
</div>

<style>
  .actions { display: flex; align-items: center; gap: 2px; }
  .done { color: var(--ok) !important; }
  .danger:hover:not(:disabled) { color: var(--danger); background: var(--danger-bg); }
</style>
