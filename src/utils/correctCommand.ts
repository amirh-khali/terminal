const distance = (a: string, b: string) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
};

// Closest known command to a mistyped one, like thefuck; null when nothing is close enough.
export const correctCommand = (typed: string, commands: string[]): string | null => {
  const [cmd, ...args] = typed.trim().split(' ');
  if (!cmd || commands.includes(cmd)) return null;
  const best = commands
    .map((c) => ({ c, d: distance(cmd.toLowerCase(), c) }))
    .sort((x, y) => x.d - y.d)[0];
  if (!best || best.d > Math.max(2, Math.floor(cmd.length / 2))) return null;
  return [best.c, ...args].join(' ');
};
