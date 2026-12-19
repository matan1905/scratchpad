<script lang="ts">
  import Icon from './Icon.svelte';
  import { ui } from '../lib/ui.svelte';
</script>

{#if ui.toast}
  {#key ui.toast.id}
    <div class="toast" role="status" aria-live="polite">
      <span>{ui.toast.message}</span>
      {#if ui.toast.action}
        {@const action = ui.toast.action}
        <button class="action" onclick={() => { action.run(); ui.dismissToast(); }}>{action.label}</button>
      {/if}
      <button class="x" aria-label="Dismiss" onclick={() => ui.dismissToast()}><Icon name="close" size={14} /></button>
    </div>
  {/key}
{/if}

<style>
  .toast {
    position: fixed;
    z-index: 60;
    bottom: calc(20px + env(safe-area-inset-bottom));
    left: 50%;
    translate: -50% 0;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 6px 6px 16px;
    border-radius: 12px;
    background: var(--toast-bg);
    color: var(--toast-text);
    font-size: 14px;
    box-shadow: var(--shadow-lg);
    animation: up 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
    white-space: nowrap;
  }
  @keyframes up { from { opacity: 0; transform: translateY(8px); } }
  .action {
    border: 0;
    border-radius: 8px;
    padding: 6px 12px;
    margin-inline-start: 6px;
    background: var(--accent);
    color: var(--on-accent);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .action:hover { filter: brightness(1.08); }
  .x {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: inherit;
    opacity: 0.6;
    cursor: pointer;
  }
  .x:hover { opacity: 1; }
</style>
