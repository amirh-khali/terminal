import { describe, it, expect } from 'vitest';
import { cowsay } from '../../src/utils/cowsay';

describe('cowsay', () => {
  it('draws a one line bubble', () => {
    expect(cowsay('hi').split('\n').slice(0, 3)).toEqual([' ____', '< hi >', ' ----']);
  });

  it('wraps long text into a multi line bubble', () => {
    const lines = cowsay('the quick brown fox jumps over the lazy dog and keeps on running far away').split('\n');

    expect(lines[1].startsWith('/ ')).toBe(true);
    expect(lines[2].startsWith('\\ ')).toBe(true);
    expect(new Set(lines.slice(1, 3).map((line) => line.length)).size).toBe(1);
    expect(lines.at(-1)).toContain('||');
  });
});
