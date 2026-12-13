<script lang="ts">
  import Ps1 from './components/Ps1.svelte';
  import Input from './components/Input.svelte';
  import History from './components/History.svelte';
  import Trex from './components/Trex.svelte';
  import { playingTrex } from './stores/trex';
  import { theme } from './stores/theme';
  import config from '../config.json';
</script>

<main
  class="h-full rounded-md p-4 overflow-auto text-xs sm:text-sm md:text-base"
  class:border-2={config.border}
  style={`background-color: ${$theme.background}; color: ${$theme.foreground}; border-color: ${$theme.green};`}
>
  {#if $playingTrex}
    <Trex />
  {/if}

  <!-- Hidden, not unmounted, so history, prompt and scroll come back exactly as they were. -->
  <div class:hidden={$playingTrex}>
    <History />

    <div class="flex flex-col md:flex-row">
      <Ps1 />

      <Input />
    </div>
  </div>
</main>
