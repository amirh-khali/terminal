<script lang="ts">
  import { afterUpdate, getContext, onMount } from 'svelte';
  import { commandHistory, history, promptUser } from '../stores/history';
  import type { TerminalContext } from '../interfaces/terminal';
  import { escapeHtml } from '../utils/git';
  import { theme } from '../stores/theme';
  import { commandWindow } from '../stores/site';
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

  // The input text is transparent; the mirror behind it shows the coloured command word.
  const syncMirror = () => mirror && (mirror.scrollLeft = input.scrollLeft);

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

  export const focus = () => input.focus();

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
    } else if (event.key === 'Tab') {
      event.preventDefault();

      const autoCompleteCommand = Object.keys(commands).find((cmd) =>
        cmd.startsWith(command),
      );

      if (autoCompleteCommand) {
        command = autoCompleteCommand;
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
        class="whitespace-pre overflow-hidden"
        style={`color: ${$theme.foreground}`}
        bind:this={mirror}
      ><CommandLine line={command} /></div>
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
      style={`color: transparent; caret-color: ${$theme.foreground}`}
      bind:value={command}
      readonly={busy}
      on:keydown={handleKeyDown}
      on:input={syncMirror}
      on:scroll={syncMirror}
      on:select={syncMirror}
      on:keyup={syncMirror}
      bind:this={input}
    />
  </div>
</div>
