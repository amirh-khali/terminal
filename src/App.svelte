<script lang="ts">
  import Site from './components/site/Site.svelte';
  import FullTerminal from './components/FullTerminal.svelte';
  import { view } from './stores/site';
  import { startRouter } from './utils/navigation';

  startRouter();
</script>

<!-- The homepage stays mounted under the full terminal, so its scroll position survives the round trip. -->
<div inert={$view === 'terminal' || undefined} aria-hidden={$view === 'terminal' || undefined}>
  <Site />
</div>

{#if $view === 'terminal'}
  <FullTerminal />
{/if}
