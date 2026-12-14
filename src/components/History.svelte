<script lang="ts">
  import { history } from '../stores/history';
  import { theme } from '../stores/theme';
  import CommandLine from './CommandLine.svelte';
  import Ps1 from './Ps1.svelte';
</script>

{#each $history as { command, outputs, html, cancelled, user }}
  <div style={`color: ${$theme.foreground}`}>
    <div class="flex flex-col md:flex-row">
      <Ps1 user={user ?? 'guest'} />

      <div class="flex">
        <p class="visible md:hidden">❯</p>

        <p class="px-2 whitespace-pre"><CommandLine line={command} />{#if cancelled}^C{/if}</p>
      </div>
    </div>

    {#each outputs as output}
      <p class="whitespace-pre overflow-x-auto mb-2" style="line-height: normal">
        {#if html}{@html output}{:else}{output}{/if}
      </p>
    {/each}
  </div>
{/each}
