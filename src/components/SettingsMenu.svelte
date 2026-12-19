<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte';
  import { settings, SIZE_MAX, SIZE_MIN, type Font, type Layout, type Theme, type Width } from '../lib/settings.svelte';
  import { store } from '../lib/notes.svelte';
  import { backupJson, downloadText, ui } from '../lib/ui.svelte';

  let root: HTMLElement;
  let fileInput: HTMLInputElement | undefined = $state();

  const layouts: { value: Layout; icon: IconName; label: string }[] = [
    { value: 'list', icon: 'list', label: 'List' },
    { value: 'tabs', icon: 'tabsLayout', label: 'Tabs' },
  ];
  const themes: { value: Theme; icon: IconName; label: string }[] = [
    { value: 'system', icon: 'auto', label: 'Match system' },
    { value: 'light', icon: 'sun', label: 'Light' },
    { value: 'dark', icon: 'moon', label: 'Dark' },
  ];
  const fonts: { value: Font; label: string }[] = [
    { value: 'sans', label: 'Sans' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Mono' },
  ];
  const widths: { value: Width; icon: IconName; label: string }[] = [
    { value: 'narrow', icon: 'narrow', label: 'Comfortable column' },
    { value: 'wide', icon: 'wide', label: 'Full width' },
  ];

  $effect(() => {
    if (!ui.settingsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!root.contains(e.target as Node)) ui.settingsOpen = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ui.settingsOpen = false;
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
    };
  });

  function exportAll() {
    const day = new Date().toISOString().slice(0, 10);
    downloadText(`scratchpad-${day}.json`, backupJson(store.notes.filter((n) => n.text.trim())), 'application/json');
  }

  async function importFile() {
    if (!fileInput) return;
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const data = JSON.parse((await file.text()).replace(/^\ufeff/, ''));
      const list = Array.isArray(data) ? data : data?.notes;
      if (!Array.isArray(list)) throw new Error('no notes');
      const n = store.importNotes(list);
      await store.flush();
      ui.notify(n ? `Imported ${n} note${n === 1 ? '' : 's'}` : 'Everything in that backup is already here');
    } catch {
      ui.notify('That file is not a Scratchpad backup');
    }
    ui.settingsOpen = false;
  }
</script>

<div class="wrap" bind:this={root}>
  <button
    class="icon-btn"
    class:on={ui.settingsOpen}
    title="Settings"
    aria-label="Settings"
    aria-expanded={ui.settingsOpen}
    onclick={() => (ui.settingsOpen = !ui.settingsOpen)}
  >
    <Icon name="settings" />
  </button>

  {#if ui.settingsOpen}
    <div class="menu" role="dialog" aria-label="Settings">
      <div class="row">
        <span>Layout</span>
        <div class="seg">
          {#each layouts as o}
            <button class:sel={settings.layout === o.value} title={o.label} aria-label={o.label} aria-pressed={settings.layout === o.value}
              onclick={() => (settings.layout = o.value)}><Icon name={o.icon} size={17} /></button>
          {/each}
        </div>
      </div>
      <div class="row">
        <span>Theme</span>
        <div class="seg">
          {#each themes as o}
            <button class:sel={settings.theme === o.value} title={o.label} aria-label={o.label} aria-pressed={settings.theme === o.value}
              onclick={() => (settings.theme = o.value)}><Icon name={o.icon} size={17} /></button>
          {/each}
        </div>
      </div>
      <div class="row">
        <span>Font</span>
        <div class="seg">
          {#each fonts as o}
            <button class="font font-{o.value}" class:sel={settings.font === o.value} title={o.label} aria-label={o.label}
              aria-pressed={settings.font === o.value} onclick={() => (settings.font = o.value)}>Aa אב</button>
          {/each}
        </div>
      </div>
      <div class="row">
        <span>Size</span>
        <div class="seg">
          <button aria-label="Smaller text" disabled={settings.size <= SIZE_MIN} onclick={() => settings.size--}><Icon name="minus" size={15} /></button>
          <output>{settings.size}</output>
          <button aria-label="Larger text" disabled={settings.size >= SIZE_MAX} onclick={() => settings.size++}><Icon name="plus" size={15} /></button>
        </div>
      </div>
      <div class="row">
        <span>Width</span>
        <div class="seg">
          {#each widths as o}
            <button class:sel={settings.width === o.value} title={o.label} aria-label={o.label} aria-pressed={settings.width === o.value}
              onclick={() => (settings.width = o.value)}><Icon name={o.icon} size={17} /></button>
          {/each}
        </div>
      </div>
      <label class="row">
        <span>Spelling</span>
        <input class="switch" type="checkbox" bind:checked={settings.spellcheck} />
      </label>
      <hr />
      <button class="wide-btn" onclick={exportAll}><Icon name="download" size={16} /> Back up all notes</button>
      <button class="wide-btn" onclick={() => fileInput?.click()}><Icon name="upload" size={16} /> Restore from backup</button>
      <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={importFile} />
    </div>
  {/if}
</div>

<style>
  .wrap { position: relative; }
  .on { background: var(--active); color: var(--text); }
  .menu {
    position: absolute;
    top: calc(100% + 6px);
    inset-inline-end: 0;
    z-index: 40;
    width: 264px;
    padding: 8px;
    border-radius: 14px;
    background: var(--popover);
    border: 1px solid var(--line);
    box-shadow: var(--shadow-lg);
    display: flex;
    flex-direction: column;
    gap: 2px;
    animation: pop 140ms cubic-bezier(0.2, 0.8, 0.2, 1);
    transform-origin: top right;
  }
  @keyframes pop {
    from { opacity: 0; transform: scale(0.96) translateY(-4px); }
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 4px 4px 4px 8px;
    min-height: 40px;
    font-size: 13px;
    color: var(--muted);
  }
  .seg {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 9px;
    background: var(--field);
  }
  .seg button {
    display: grid;
    place-items: center;
    min-width: 34px;
    height: 30px;
    padding: 0 6px;
    border: 0;
    border-radius: 7px;
    background: none;
    color: var(--muted);
    cursor: pointer;
    font: inherit;
    font-size: 13px;
    transition: background 100ms, color 100ms;
  }
  .seg button:hover:not(:disabled) { color: var(--text); }
  .seg button.sel {
    background: var(--bg);
    color: var(--text);
    box-shadow: var(--shadow-sm), 0 0 0 1px var(--line);
  }
  .seg button:disabled { opacity: 0.35; cursor: default; }
  .font-sans { font-family: var(--sans); }
  .font-serif { font-family: var(--serif); }
  .font-mono { font-family: var(--mono); font-size: 12px !important; }
  output {
    min-width: 28px;
    text-align: center;
    color: var(--text);
    font-variant-numeric: tabular-nums;
  }
  .switch {
    appearance: none;
    width: 38px;
    height: 22px;
    border-radius: 11px;
    background: var(--field);
    border: 1px solid var(--line);
    position: relative;
    cursor: pointer;
    margin-inline-end: 4px;
    transition: background 150ms;
  }
  .switch::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--bg);
    box-shadow: var(--shadow-sm);
    transition: transform 150ms;
  }
  .switch:checked { background: var(--accent); border-color: var(--accent); }
  .switch:checked::after { transform: translateX(16px); }
  .switch:focus-visible { outline: 2px solid var(--accent-line); outline-offset: 2px; }
  hr { border: 0; border-top: 1px solid var(--line); margin: 6px 4px; }
  .wide-btn {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 36px;
    padding: 0 10px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--text);
    font: inherit;
    font-size: 13px;
    cursor: pointer;
    text-align: start;
  }
  .wide-btn:hover { background: var(--hover); }
</style>
