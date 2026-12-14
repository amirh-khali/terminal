<script lang="ts">
  import Terminal from '../Terminal.svelte';
  import WindowButtons from '../WindowButtons.svelte';
  import { theme } from '../../stores/theme';
  import { onDestroy } from 'svelte';
  import { history } from '../../stores/history';
  import { guestTried, pendingCommand, termWindow, view } from '../../stores/site';
  import { navigate, transition } from '../../utils/navigation';
  import config from '../../../config.json';

  let terminal: Terminal;
  let windowEl: HTMLDivElement;

  // Gentle nudge: if nobody touches the window for a while after its intro, its border pulses once.
  const NUDGE_AFTER_MS = 5000;
  let nudge = false;
  let touched = false;
  let nudgeTimer: ReturnType<typeof setTimeout> | undefined;
  const onScreen = () => {
    const box = windowEl?.getBoundingClientRect();
    return !!box && box.top >= 0 && box.bottom <= innerHeight;
  };
  const tried = () => $guestTried || $history.some((entry) => !entry.user);
  const reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const scheduleNudge = () => {
    if (reducedMotion || touched || tried()) return;
    nudgeTimer = setTimeout(function check() {
      if (touched || tried()) return;
      // Off screen it would go unseen; look again in a moment.
      if (!onScreen()) return void (nudgeTimer = setTimeout(check, 2000));
      nudge = true;
    }, NUDGE_AFTER_MS);
  };
  // On desktop the window takes the keyboard as soon as it can be typed into (after the intro, or on restore),
  // so visitors can just start typing. Phones are left alone: focusing would pop up the keyboard.
  const desktop = !!window.matchMedia?.('(pointer: fine)').matches;
  const onReady = () => {
    if (desktop) terminal?.focus();
    scheduleNudge();
  };

  const touch = () => {
    touched = true;
    clearTimeout(nudgeTimer);
  };
  onDestroy(() => clearTimeout(nudgeTimer));

  const host = import.meta.env.VITE_PROMPT_HOST || window.location.hostname;

  // Full screen: the window grows into the full terminal; a command that needed more room runs there.
  const expand = (command = '') => navigate('terminal', () => pendingCommand.set(command));
  const minimize = () => transition('minimize', () => termWindow.set('minimized'));
  // Closing ends the session, like closing a terminal app; the dock opens a fresh one.
  const close = () =>
    transition('close', () => {
      termWindow.set('closed');
      history.set([]);
    });
</script>

{#if $termWindow === 'open'}
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    class="window"
    class:named={$view === 'home'}
    class:nudge
    bind:this={windowEl}
    on:pointerdown={touch}
    on:keydown={touch}
    on:animationend={() => (nudge = false)}
    style={`--term-bg: ${$theme.background}; --term-fg: ${$theme.foreground}; --term-accent: ${$theme.yellow};`}
  >
    <div class="bar">
      <WindowButtons on:close={close} on:minimize={minimize} on:zoom={() => expand()} />
      <span class="title">guest@{host}</span>
    </div>

    <div class="body text-sm">
      {#if $view === 'home'}
        <Terminal
          bind:this={terminal}
          embedded
          allow={config.site.miniCommands}
          intro={config.site.intro}
          owner={config.site.owner}
          placeholder={config.site.placeholder}
          on:ready={onReady}
          {expand}
        />
      {/if}
    </div>

    <div class="chips">
      <span class="try">Try:</span>
      {#each config.site.chips as chip}
        <button type="button" class="chip" title={chip.label} on:click={() => terminal?.run(chip.command)}>{chip.command}</button>
      {/each}
    </div>
  </div>
  {#if config.site.hint}<p class="hint">{config.site.hint}</p>{/if}
{/if}

<style>
  .window {
    background: var(--term-bg);
    color: var(--term-fg);
    border: 1px solid var(--term-edge);
    border-radius: 14px;
    overflow: hidden;
    box-shadow: var(--term-shadow);
    display: flex;
    flex-direction: column;
  }

  /* Only one element may carry the name; while the full terminal is open it has it. */
  .named {
    view-transition-name: term-window;
  }

  .bar {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 14px 4px;
  }

  .title {
    font: 12px/1 'Cascadia Code', ui-monospace, monospace;
    opacity: 0.55;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .body {
    height: 260px;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 6px 14px 14px;
  }

  .nudge {
    animation: nudge 1.2s ease-in-out 2;
  }

  @keyframes nudge {
    50% {
      box-shadow: var(--term-shadow), 0 0 0 6px color-mix(in srgb, var(--accent) 45%, transparent);
    }
  }

  .try {
    font: 600 13px/1 var(--font-body);
    opacity: 0.6;
    align-self: center;
  }

  .hint {
    font-size: 14px;
    color: var(--muted);
    margin: 10px 4px 0;
  }

  .chip {
    font: 13px/1 'Cascadia Code', ui-monospace, monospace;
    color: var(--term-fg);
    background: color-mix(in srgb, var(--term-fg) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--term-fg) 16%, transparent);
    border-radius: 999px;
    padding: 8px 14px;
    cursor: pointer;
  }

  .chip:hover {
    border-color: var(--term-accent);
    background: color-mix(in srgb, var(--term-accent) 16%, transparent);
  }

  .chip:focus-visible {
    outline: 2px solid var(--term-accent);
    outline-offset: 2px;
  }

  @media (max-width: 640px) {
    .body {
      height: 240px;
    }
  }
</style>
