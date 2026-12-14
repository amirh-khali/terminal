<script lang="ts">
  import { pendingCommand } from '../../stores/site';
  import { navigate } from '../../utils/navigation';
  import config from '../../../config.json';

  // A section's matching terminal command (config.site.sections); clicking runs it in the full terminal.
  export let section: keyof typeof config.site.sections;

  const command = config.site.sections[section];
</script>

{#if command}
  <button type="button" class="hint" title="Run this in the terminal" on:click={() => navigate('terminal', () => pendingCommand.set(command))}>
    <span aria-hidden="true">$</span> {command}
  </button>
{/if}

<style>
  .hint {
    font: 14px/1 'Cascadia Code', ui-monospace, monospace;
    color: var(--muted);
    background: transparent;
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 7px 12px;
    cursor: pointer;
    white-space: nowrap;
  }

  .hint span {
    color: var(--accent);
  }

  .hint:hover {
    color: var(--ink);
    border-color: var(--accent);
  }
</style>
