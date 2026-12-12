<script lang="ts">
  import { afterUpdate, onMount } from 'svelte';
  import { commandHistory, history } from '../stores/history';
  import { theme } from '../stores/theme';
  import { commands, htmlCommands } from '../utils/commands';
  import { correctCommand } from '../utils/correctCommand';
  import CommandLine from './CommandLine.svelte';

  let command = '';
  let historyIndex = -1;

  let input: HTMLInputElement;
  let mirror: HTMLDivElement;

  // The input text is transparent; the mirror behind it shows the coloured command word.
  const syncMirror = () => mirror && (mirror.scrollLeft = input.scrollLeft);

  // Lines cancelled with Ctrl+C stay on screen but, like in bash, are not fixed by `fuck`.
  $: typed = $history.filter((entry) => !entry.cancelled);

  onMount(() => {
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
    input.scrollIntoView({ behavior: 'smooth', block: 'end' });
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

  const runCommand = async (line: string) => {
    const [commandName, ...args] = line.split(' ');

    if (commandName !== 'clear' && commandName !== 'cls') {
      $commandHistory = [...$commandHistory, line];
    }

    if (commandName === 'fuck') {
      fixPreviousCommand(line);

      return;
    }

    const commandFunction = commands[commandName];

    if (commandFunction) {
      const output = await commandFunction(args);

      if (commandName !== 'clear' && commandName !== 'cls') {
        $history = [
          ...$history,
          { command: line, outputs: [output], html: htmlCommands.includes(commandName) }
        ];
      }
    } else {
      const output = `${commandName}: command not found`;

      $history = [...$history, { command: line, outputs: [output] }];
    }
  };

  const handleKeyDown = async (event: KeyboardEvent) => {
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
    input.focus();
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
      on:keydown={handleKeyDown}
      on:input={syncMirror}
      on:scroll={syncMirror}
      on:select={syncMirror}
      on:keyup={syncMirror}
      bind:this={input}
    />
  </div>
</div>
