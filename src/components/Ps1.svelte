<script>
  import { theme } from '../stores/theme';
  let hostname = window.location.hostname;
</script>

<h1 class="font-bold flex shrink-0 whitespace-nowrap">
  <span style={`color: ${$theme.yellow};`}>guest</span>
  <span style={`color: ${$theme.white}`}>@</span>
  <span style={`color: ${$theme.green}`}>{hostname}</span>
  <span style={`color: ${$theme.red}`}>:~$</span>
</h1>
