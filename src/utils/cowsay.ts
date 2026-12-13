const WIDTH = 38;

const COW = `
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||`;

const wrap = (text: string): string[] =>
  text.split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];

    if (last !== undefined && `${last} ${word}`.length <= WIDTH) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }

    return lines;
  }, []);

export const cowsay = (text: string): string => {
  const lines = wrap(text.trim() || 'Moo.');
  const width = Math.max(...lines.map((line) => line.length));
  const border = (left: string, right: string, line: string) => `${left} ${line.padEnd(width)} ${right}`;
  const bubble =
    lines.length === 1
      ? [border('<', '>', lines[0])]
      : lines.map((line, i) =>
          i === 0 ? border('/', '\\', line) : i === lines.length - 1 ? border('\\', '/', line) : border('|', '|', line)
        );

  return [` ${'_'.repeat(width + 2)}`, ...bubble, ` ${'-'.repeat(width + 2)}`].join('\n') + COW;
};
