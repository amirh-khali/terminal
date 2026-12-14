<script lang="ts">
  import { afterUpdate, getContext, onMount } from 'svelte';
  import { commandHistory, history, promptUser } from '../stores/history';
  import type { TerminalContext } from '../interfaces/terminal';
  import { escapeHtml } from '../utils/git';
  import { theme } from '../stores/theme';
  import { commandWindow, guestTried } from '../stores/site';
  import config from '../../config.json';
  import { commands, htmlCommands } from '../utils/commands';
  import { correctCommand } from '../utils/correctCommand';
  import CommandLine from './CommandLine.svelte';

  let command = '';
  let historyIndex = -1;
  // True while a line is typed for the visitor (intro, chips); their own typing waits.
  let busy = false;

  const host = getContext<TerminalContext | undefined>('terminal');
  const embedded = !!host?.embedded;
  const reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pause = (ms: number) => new Promise((done) => setTimeout(done, reducedMotion ? 0 : ms));

  let input: HTMLInputElement;
  let mirror: HTMLDivElement;
  let focused = false;
  // Where the block cursor sits, in characters.
  let caret = 0;

  // The input text and caret are transparent; the mirror behind it shows the coloured command word,
  // the suggestion and a block cursor, like a real terminal.
  const syncMirror = () => {
    if (!mirror || !input) return;
    mirror.scrollLeft = input.scrollLeft;
    caret = focused ? (input.selectionStart ?? command.length) : command.length;
  };

  // Suggestions: the config's ready-made lines first (so "git l" offers "git log --oneline"), then command names.
  const suggestions = [
    ...new Set([
      ...config.site.chips.map((chip) => chip.command),
      ...Object.values(config.site.sections),
      ...Object.keys(commands)
    ])
  ];
  $: suggestion =
    command && !busy && caret >= command.length ? (suggestions.find((s) => s.startsWith(command) && s !== command) ?? '') : '';
  $: ghost = suggestion.slice(command.length);
  const ready = host?.ready;
  $: hintCommand = embedded && !command && !busy && !$guestTried && $ready ? (host?.placeholder ?? '') : '';
  $: placeholder = hintCommand ? `try: ${hintCommand}` : '';
  // The block shows the character it covers, inverted, as terminals do.
  $: underCursor = command[caret] ?? ghost[0] ?? placeholder[0] ?? ' ';

  // Lines cancelled with Ctrl+C stay on screen but, like in bash, are not fixed by `fuck`.
  $: typed = $history.filter((entry) => !entry.cancelled);

  onMount(() => {
    // An embedded terminal waits for a click, so the page does not jump to it or open the phone keyboard.
    if (embedded) return;

    input.focus();

    if ($history.length === 0) {
      const command = commands['banner'] as () => string;

      if (command) {
        const output = command();

        $history = [...$history, { command: 'banner', outputs: [output] }];
      }
    }
  });

  onMount(() => {
    // Touch devices move the caret without key events.
    const onSelection = () => focused && syncMirror();
    document.addEventListener('selectionchange', onSelection);

    return () => document.removeEventListener('selectionchange', onSelection);
  });

  afterUpdate(() => {
    syncMirror();
    // scrollIntoView would also scroll the page around an embedded terminal.
    if (embedded) host!.scrollToEnd();
    else input.scrollIntoView({ behavior: 'smooth', block: 'end' });
  });

  const fixPreviousCommand = (line: string) => {
    const previous = typed[typed.length - 1]?.command ?? '';
    const known = Object.keys(commands).filter((name) => name !== 'fuck');
    const fixed = correctCommand(previous, known);
    const output = fixed
      ? `${fixed} [enter]`
      : previous
        ? `No fucks given: nothing close to '${previous}'.`
        : 'No previous command to fix.';

    $history = [...$history, { command: line, outputs: [output] }];

    if (fixed) {
      setTimeout(() => runCommand(fixed), 400);
    }
  };

  const miniHelp = () => {
    const run = (name: string) => `<button type="button" data-run="${name}" class="underline">${name}</button>`;

    return `Commands here: ${host!.allow!.filter((name) => name in commands).map(run).join(' ')}\n`
      + `Want more room? Open the <button type="button" data-expand="" class="underline">full terminal</button>.`;
  };

  // An embedded terminal answers a few commands itself and sends the rest to the full terminal.
  const embeddedOutput = (commandName: string, line: string): string | null => {
    if (!embedded) return null;
    if (commandName === 'help') return miniHelp();
    if (commandName === 'home') return "You're already on the home page.";
    // Games and other full-screen commands open the full terminal and run there.
    if (host!.allow && commandName in commands && !host!.allow.includes(commandName)) {
      setTimeout(() => host!.expand(line), 300);

      return `Opening the full terminal for ${escapeHtml(commandName)}...`;
    }

    return null;
  };

  const runCommand = async (line: string, user = 'guest') => {
    const [commandName, ...args] = line.split(' ');
    const by = user === 'guest' ? {} : { user };

    if (commandName !== 'clear' && commandName !== 'cls' && user === 'guest') {
      $commandHistory = [...$commandHistory, line];
    }

    if (user === 'guest') guestTried.set(true);

    const local = embeddedOutput(commandName, line);

    if (local !== null) {
      $history = [...$history, { command: line, outputs: [local], html: true, ...by }];

      return;
    }

    if (commandName === 'fuck') {
      fixPreviousCommand(line);

      return;
    }

    const commandFunction = commands[commandName];

    if (commandFunction) {
      commandWindow.set(embedded ? input.closest<HTMLElement>('.window') : null);
      const output = await commandFunction(args);

      if (commandName !== 'clear' && commandName !== 'cls') {
        $history = [
          ...$history,
          { command: line, outputs: [output], html: htmlCommands.includes(commandName), ...by }
        ];
      }
    } else {
      const output = `${commandName}: command not found`;

      $history = [...$history, { command: line, outputs: [output], ...by }];
    }
  };

  // Types a line as if someone were at the keyboard, then runs it (or shows a given output instead).
  export const typeAndRun = async (line: string, { user = 'guest', output }: { user?: string; output?: string } = {}) => {
    if (busy) return;

    busy = true;
    $promptUser = user;
    command = '';

    for (const char of line) {
      command += char;
      await pause(40 + Math.random() * 45);
    }

    await pause(250);

    if (output === undefined) await runCommand(line, user);
    else $history = [...$history, { command: line, outputs: [output], ...(user === 'guest' ? {} : { user }) }];

    command = '';
    historyIndex = -1;
    $promptUser = 'guest';
    busy = false;
  };

  // preventScroll: focusing the homepage window must not move the page.
  export const focus = () => input.focus({ preventScroll: true });

  const handleKeyDown = async (event: KeyboardEvent) => {
    if (busy) {
      event.preventDefault();

      return;
    }

    if (event.key === 'Enter') {
      if (!command.split(' ')[0]) {
        return;
      }

      await runCommand(command);
      command = '';
      historyIndex = -1;
    } else if (event.key === 'ArrowUp') {
      if (historyIndex < $commandHistory.length - 1) {
        historyIndex++;

        command = $commandHistory[$commandHistory.length - 1 - historyIndex];
      }

      event.preventDefault();
    } else if (event.key === 'ArrowDown') {
      if (historyIndex > -1) {
        historyIndex--;
        command =
          historyIndex >= 0
            ? $commandHistory[$commandHistory.length - 1 - historyIndex]
            : '';
      }
      event.preventDefault();
    } else if (event.key === 'Tab' || (event.key === 'ArrowRight' && (ghost || hintCommand) && input.selectionStart === command.length)) {
      // Tab, or → at the end of the line, takes the suggestion (or, on an empty line, the hint's command).
      if (event.key === 'Tab') event.preventDefault();
      if (suggestion || hintCommand) {
        event.preventDefault();
        command = suggestion || hintCommand;
      }
    } else if (
      event.ctrlKey &&
      event.key === 'c' &&
      input.selectionStart === input.selectionEnd &&
      !window.getSelection()?.toString()
    ) {
      event.preventDefault();

      $history = [...$history, { command, outputs: [], cancelled: true }];
      command = '';
      historyIndex = -1;
    } else if (event.ctrlKey && event.key === 'l') {
      event.preventDefault();

      $history = [];
    }
  };
</script>

<svelte:window
  on:click={() => {
    if (!embedded) input.focus();
  }}
/>

<div class="flex w-full">
  <p class="visible md:hidden">❯</p>

  <div class="relative w-full">
    <div class="absolute inset-0 px-2 pointer-events-none" aria-hidden="true">
      <div
        class="mirror whitespace-pre overflow-hidden"
        style={`color: ${$theme.foreground}`}
        bind:this={mirror}
      ><CommandLine line={command} /><span class="dim">{ghost}{placeholder}</span><span
          class="cursor"
          style={`left: ${caret}ch; background: ${$theme.foreground}; color: ${$theme.background}`}
        >{underCursor}</span></div>
    </div>

    <input
      id="command-input"
      name="command-input"
      aria-label="Command input"
      class="relative w-full px-2 bg-transparent outline-none"
      type="text"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      style="color: transparent; caret-color: transparent"
      bind:value={command}
      readonly={busy}
      on:keydown={handleKeyDown}
      on:input={syncMirror}
      on:scroll={syncMirror}
      on:select={syncMirror}
      on:keyup={syncMirror}
      on:focus={() => (focused = true)}
      on:blur={() => (focused = false)}
      bind:this={input}
    />
  </div>
</div>

<style>
  /* Fills the input line, so the cursor has a height even when the line is empty. */
  .mirror {
    position: relative;
    height: 100%;
  }

  /* A block cursor on top of the text, showing the covered character inverted. */
  .cursor {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1ch;
    text-align: center;
    animation: blink 1.1s steps(1) infinite;
  }

  .dim {
    opacity: 0.45;
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cursor {
      animation: none;
    }
  }
</style>
