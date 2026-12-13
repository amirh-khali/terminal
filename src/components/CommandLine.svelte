<script lang="ts">
  import { theme } from '../stores/theme';
  import { commands } from '../utils/commands';

  export let line: string;

  $: word = line.split(' ')[0];
  $: known = word !== '' && Object.keys(commands).includes(word);
</script>

{#if known}<span style={`color: ${$theme.yellow}`}>{word}</span>{line.slice(word.length)}{:else}{line}{/if}
