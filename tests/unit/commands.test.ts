import { describe, it, expect, beforeEach, vi } from 'vitest';
import resume from '../../resume.json';
import config from '../../config.json';
import { get } from 'svelte/store';
import { siteUrl } from '../../src/utils/url';
import { view } from '../../src/stores/site';
import { commands } from '../../src/utils/commands';
import { history } from '../../src/stores/history';
import { theme } from '../../src/stores/theme';
import { getResume } from '../../src/utils/resume';

vi.mock('../../src/utils/resume', () => ({ getResume: vi.fn() }));

describe('commands', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('location', { hostname: 'test-host' });
  });

  describe('help', () => {
    it('should list commands in the flat format', () => {
      const result = commands.help([]);
      expect(result).toContain('Available commands:');
      expect(result).toContain('  cowsay    - configurable speaking cow');
      expect(result).toContain('  git       - browse my career as a git repository');
      expect(result).toContain('  theme [arg] - use wide range of themes');
      expect(result).toContain('[ctrl+l]  clear terminal');
      expect(result).not.toContain('Productivity:');
    });

    it('should only mention commands that exist', () => {
      const listed = commands.help([]).match(/^  ([a-z]+)\b/gm)!.map((line) => line.trim());
      listed.forEach((name) => expect(commands).toHaveProperty(name));
    });
  });

  describe('whoami', () => {
    it('should return guest', () => {
      const result = commands.whoami([]);
      expect(result).toBe('guest');
    });
  });

  describe('date', () => {
    it('should return formatted date', () => {
      const result = commands.date([]);
      expect(result).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    });
  });

  describe('editor commands', () => {
    it('vim should suggest emacs', () => {
      const result = commands.vim([]);
      expect(result).toBe('why use vim? try \'emacs\'');
    });

    it('emacs should suggest vim', () => {
      const result = commands.emacs([]);
      expect(result).toBe('why use emacs? try \'vim\'');
    });
  });

  describe('echo', () => {
    it('should echo arguments', () => {
      const result = commands.echo(['hello', 'world']);
      expect(result).toBe('hello world');
    });

    it('should handle single argument', () => {
      const result = commands.echo(['test']);
      expect(result).toBe('test');
    });

    it('should handle no arguments', () => {
      const result = commands.echo([]);
      expect(result).toBe('');
    });
  });

  describe('theme', () => {
    it('should return usage when no args provided', () => {
      const result = commands.theme([]);
      expect(result).toContain('Usage: theme [args]');
    });

    it('should list themes with ls command', () => {
      const result = commands.theme(['ls']);
      expect(result).toContain(',');
      expect(result).toContain('github.com');
    });

    it('should set theme with set command', () => {
      const result = commands.theme(['set', 'gruvboxdark']);
      expect(result).toContain('Theme set to gruvboxdark');
    });

    it('should return error for unknown theme', () => {
      const result = commands.theme(['set', 'unknown']);
      expect(result).toContain('not found');
    });

    it('should return usage for invalid subcommand', () => {
      const result = commands.theme(['invalid']);
      expect(result).toContain('Usage: theme [args]');
    });
  });

  describe('repo', () => {
    it('should open repository URL', () => {
      const mockOpen = vi.fn();
      vi.stubGlobal('open', mockOpen);

      const result = commands.repo([]);

      expect(mockOpen).toHaveBeenCalledWith(
        expect.stringContaining('github.com'),
        '_blank',
      );
      expect(result).toContain('Opening repository...');
    });
  });

  describe('email', () => {
    it('should open mailto link', () => {
      const mockOpen = vi.fn();
      vi.stubGlobal('open', mockOpen);

      const result = commands.email([]);

      expect(mockOpen).toHaveBeenCalledWith(expect.stringContaining('mailto:'));
      expect(result).toContain('Opening mailto:');
    });
  });

  describe('personal links', () => {
    it.each([
      ['resume', siteUrl(config.resumePageUrl)],
      ...['GitHub', 'Instagram', 'LinkedIn', 'Telegram'].map((network) => [
        network.toLowerCase(),
        resume.basics.profiles.find((p) => p.network === network)!.url
      ]),
      ['koobs', 'https://youtu.be/yiLXNmPcEzw'],
    ])('%s should open %s', (name, url) => {
      const mockOpen = vi.fn();
      vi.stubGlobal('open', mockOpen);

      commands[name]([]);

      expect(mockOpen).toHaveBeenCalledWith(url, '_blank');
    });

    it('home should go back to the homepage', () => {
      vi.useFakeTimers();
      view.set('terminal');

      expect(commands.home([])).toBe('Going back to the home page...');
      vi.runAllTimers();

      expect(get(view)).toBe('home');
      vi.useRealTimers();
    });
  });

  describe('projects', () => {
    it('should link non-fork repositories', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        json: () =>
          Promise.resolve([
            { name: 'terminal', html_url: 'https://github.com/AmirH-KHALI/terminal', fork: false },
            { name: 'forked', html_url: 'https://github.com/AmirH-KHALI/forked', fork: true },
          ]),
      });

      const result = await commands.projects([]);

      expect(result).toBe('<a href="https://github.com/AmirH-KHALI/terminal" target="_blank">terminal</a>');
    });

    it('should report errors', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      global.fetch = vi.fn().mockRejectedValue(new Error('rate limited'));

      expect(await commands.projects([])).toBe('Could not load projects from GitHub.');
    });
  });

  describe('uptime', () => {
    it('should count experience from the first job', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 11, 12, 10, 30));
      vi.mocked(getResume).mockResolvedValue({
        basics: { name: 'Jane' },
        work: [
          { name: 'Acme', startDate: '2023-02' },
          { name: 'Globex', startDate: '2020-08', endDate: '2021-11' },
          { name: 'Acme', startDate: '2025-02' },
        ],
      });

      const result = await commands.uptime([]);

      expect(result).toContain('10:30:00 up 6 years, 4 months since first commit at Globex (Aug 2020), 2 companies');
      vi.useRealTimers();
    });

    it('should report missing resume data', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(getResume).mockRejectedValue(new Error('offline'));

      expect(await commands.uptime([])).toBe('uptime: could not read resume data');
    });
  });

  describe('neofetch', () => {
    it('should show system info with a phone-hidden logo', () => {
      const result = commands.neofetch([]) as string;

      expect(result).toContain('hidden sm:table-cell');
      expect(result).toContain(`Author</span>: ${resume.basics.name} (${resume.basics.email})`);
    });
  });

  describe('cowsay', () => {
    it('should say the given text', async () => {
      expect(await commands.cowsay(['moo'])).toContain('< moo >');
    });

    it('should fall back to a quote when offline', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('offline'));

      expect(await commands.cowsay([])).toContain('Linus Torvalds');
    });
  });

  describe('clear', () => {
    it('should clear history', () => {
      const setSpy = vi.spyOn(history, 'set');

      const result = commands.clear([]);

      expect(setSpy).toHaveBeenCalledWith([]);
      expect(result).toBe('');
    });

    it('cls should clear history too', () => {
      const setSpy = vi.spyOn(history, 'set');

      expect(commands.cls([])).toBe('');
      expect(setSpy).toHaveBeenCalledWith([]);
    });
  });

  describe('weather', async () => {
    it('should return usage when no city provided', async () => {
      const result = await commands.weather([]);
      expect(result).toContain('Usage: weather [city]');
    });

    it('should fetch weather for city', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        text: () => Promise.resolve('Weather report'),
      });

      const result = await commands.weather(['Brussels']);
      expect(result).toBe('Weather report');
      expect(global.fetch).toHaveBeenCalledWith('https://wttr.in/Brussels?ATm');
    });

    it('should fetch current conditions only on phones', async () => {
      vi.stubGlobal('innerWidth', 390);
      global.fetch = vi.fn().mockResolvedValue({ text: () => Promise.resolve('') });

      await commands.weather(['Tehran']);
      expect(global.fetch).toHaveBeenCalledWith('https://wttr.in/Tehran?ATm0');
      vi.unstubAllGlobals();
    });

    it('weather explains when wttr.in cannot be reached', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('offline'));

      expect(await commands.weather(['Brussels'])).toBe('Could not reach wttr.in. Try again in a moment.');
    });
  });

  describe('banner', () => {
    it('should introduce the owner', () => {
      const result = commands.banner([]);
      expect(result).toContain('█');
      expect(result).toContain('This is Amirhossein Ahmadi. A Software Engineer.');
    });
  });

  describe('calc', () => {
    it('returns usage when no expression', () => {
      const result = commands.calc([]);
      expect(result).toContain('Usage: calc');
    });

    it('evaluates a simple expression', () => {
      expect(commands.calc(['2+2'])).toBe('4');
    });

    it('joins multi-arg expressions', () => {
      expect(commands.calc(['2', '+', '3', '*', '4'])).toBe('14');
    });

    it('handles parentheses', () => {
      expect(commands.calc(['(3', '+', '4)', '*', '2', '-', '1'])).toBe('13');
    });

    it("returns error message for unknown operator '**'", () => {
      const result = commands.calc(['2', '**', '8']);
      expect(result).toContain("unknown operator '**'");
    });

    it('returns error for division by zero', () => {
      expect(commands.calc(['100', '/', '0'])).toContain('division by zero');
    });

    it('returns error for invalid input', () => {
      expect(commands.calc(['abc'])).toContain('error');
    });
  });

  describe('convert', () => {
    it('returns usage when no args', () => {
      const result = commands.convert([]);
      expect(result).toContain('Usage: convert');
      expect(result).toContain('length');
      expect(result).toContain('temperature');
    });

    it('returns usage when "to" keyword missing', () => {
      const result = commands.convert(['100', 'km', 'mi']);
      expect(result).toContain('Usage: convert');
    });

    it('converts km to mi', () => {
      const result = commands.convert(['100', 'km', 'to', 'mi']);
      expect(result).toContain('100 km =');
      expect(result).toContain('mi');
    });

    it('converts 0 C to 32 F', () => {
      const result = commands.convert(['0', 'C', 'to', 'F']);
      expect(result).toContain('= 32');
    });

    it('converts 1 GiB to 1024 MiB', () => {
      const result = commands.convert(['1', 'GiB', 'to', 'MiB']);
      expect(result).toContain('1 GiB = 1024 MiB');
    });

    it('rejects cross-category conversion', () => {
      const result = commands.convert(['1', 'km', 'to', 'kg']);
      expect(result).toContain('cannot convert');
    });

    it('rejects unknown unit', () => {
      const result = commands.convert(['1', 'foo', 'to', 'm']);
      expect(result).toContain("unknown unit 'foo'");
    });

    it('rejects non-numeric value', () => {
      const result = commands.convert(['abc', 'km', 'to', 'mi']);
      expect(result).toContain('not a valid number');
    });
  });
});
