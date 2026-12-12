import packageJson from "../../package.json";
import config from "../../config.json";
import themes from "../../themes.json";
import { get } from "svelte/store";
import { history } from "../stores/history";
import { theme } from "../stores/theme";
import { CalcError, evaluate } from "./calc";
import { convert, listSupportedUnits } from "./convert";
import { cowsay } from "./cowsay";
import { neofetch } from "./neofetch";
import { git } from "./git";
import { getResume } from "./resume";
import { openMatrix } from "./matrix";
import { todoManager } from "./todo";
import { openTrex } from "./trex";

const hostname = window.location.hostname;

export const htmlCommands = ["neofetch", "projects", "git"];

const openUrl = (url: string, name: string) => {
  window.open(url, "_blank");

  return `Opening ${name}...`;
};

export const commands: Record<string, (args: string[]) => Promise<string> | string> = {
  help: () => {
    const categories = {
      System: ["help", "clear", "date", "exit", "neofetch", "fuck"],
      Productivity: ["todo", "weather"],
      Math: ["calc", "convert"],
      Customization: ["theme", "banner"],
      Career: ["git", "uptime"],
      Network: ["curl", "hostname", "whoami"],
      "About me": ["resume", "projects", "repo", "home"],
      Contact: ["email", "github", "linkedin", "telegram", "instagram"],
      Fun: ["echo", "cowsay", "sudo", "vi", "vim", "emacs", "matrix", "trex"],
    };

    let output = "Available commands:\n\n";

    for (const [category, cmds] of Object.entries(categories)) {
      output += `${category}:\n`;
      output += cmds.map((cmd) => `  ${cmd}`).join("\n");
      output += "\n\n";
    }

    output +=
      'Type "[command] help" or "[command]" without args for more info.';

    return output;
  },
  hostname: () => hostname,
  whoami: () => "guest",
  date: () => new Date().toLocaleString(),
  vi: () => `why use vi? try 'emacs'`,
  vim: () => `why use vim? try 'emacs'`,
  emacs: () => `why use emacs? try 'vim'`,
  echo: (args: string[]) => args.join(" "),
  sudo: (args: string[]) => {
    window.open("https://www.youtube.com/watch?v=dQw4w9WgXcQ");

    return `Permission denied: unable to run the command '${args[0]}' as root.`;
  },
  theme: (args: string[]) => {
    const usage = `Usage: theme [args].
    [args]:
      ls: list all available themes
      set: set theme to [theme]

    [Examples]:
      theme ls
      theme set gruvboxdark
    `;
    if (args.length === 0) {
      return usage;
    }

    switch (args[0]) {
      case "ls": {
        let result = themes.map((t) => t.name.toLowerCase()).join(", ");
        result += `You can preview all these themes here: ${packageJson.repository.url}/tree/master/docs/themes`;

        return result;
      }

      case "set": {
        if (args.length !== 2) {
          return usage;
        }

        const selectedTheme = args[1];
        const t = themes.find((t) => t.name.toLowerCase() === selectedTheme);

        if (!t) {
          return `Theme '${selectedTheme}' not found. Try 'theme ls' to see all available themes.`;
        }

        theme.set(t);

        return `Theme set to ${selectedTheme}`;
      }

      default: {
        return usage;
      }
    }
  },
  repo: () => {
    window.open(packageJson.repository.url, "_blank");

    return "Opening repository...";
  },
  clear: () => {
    history.set([]);

    return "";
  },
  email: () => {
    window.open(`mailto:${packageJson.author.email}`);

    return `Opening mailto:${packageJson.author.email}...`;
  },
  resume: () => openUrl(config.resumePageUrl, "resume"),
  projects: async () => {
    try {
      const response = await fetch(`https://api.github.com/users/${config.social.github}/repos?per_page=100`);
      const repos: { name: string; html_url: string; fork: boolean }[] = await response.json();

      return repos
        .filter((repo) => !repo.fork)
        .map((repo) => `<a href="${repo.html_url}" target="_blank">${repo.name}</a>`)
        .join("\n");
    } catch (error) {
      console.error(error);

      return "Could not load projects from GitHub.";
    }
  },
  github: () => openUrl(`https://github.com/${config.social.github}/`, "github"),
  instagram: () => openUrl(`https://www.instagram.com/${config.social.instagram}/`, "instagram"),
  linkedin: () => openUrl(`https://www.linkedin.com/in/${config.social.linkedin}/`, "linkedin"),
  telegram: () => openUrl(`https://t.me/${config.social.telegram}/`, "telegram"),
  home: () => {
    setTimeout(() => window.location.replace(packageJson.author.url), 1000);

    return "Redirecting to the home page...";
  },
  koobs: () => {
    window.open("https://youtu.be/yiLXNmPcEzw", "_blank");

    return "Inas ke badeee:D";
  },
  neofetch: () => neofetch(get(theme)),
  cowsay: async (args: string[]) => {
    if (args.length > 0) {
      return cowsay(args.join(" "));
    }

    try {
      const response = await fetch("https://api.quotable.io/random");
      const { content, author } = await response.json();

      return cowsay(`“${content}” — ${author}`);
    } catch {
      return cowsay("Talk is cheap. Show me the code. — Linus Torvalds");
    }
  },
  weather: async (args: string[]) => {
    const city = args.join("+");

    if (!city) {
      return "Usage: weather [city]. Example: weather Brussels";
    }

    const currentOnly = window.innerWidth < 640 ? "0" : "";
    const weather = await fetch(`https://wttr.in/${city}?ATm${currentOnly}`);

    return weather.text();
  },
  git,
  uptime: async () => {
    try {
      const { work = [] } = await getResume();
      const first = [...work].sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
      const [year, month = 1] = first.startDate.split("-").map(Number);
      const now = new Date();
      const months = (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month;
      const companies = new Set(work.map((job) => job.name)).size;
      const started = new Date(year, month - 1).toLocaleString("en", { month: "short", year: "numeric" });

      return ` ${now.toTimeString().slice(0, 8)} up ${Math.floor(months / 12)} years, ${months % 12} months since first commit at ${first.name} (${started}), ${companies} companies, load average: Kotlin 0.92, Kafka 0.88, Kubernetes 0.75`;
    } catch (error) {
      console.error(error);

      return "uptime: could not read resume data";
    }
  },
  fuck: () => "No previous command to fix.",
  matrix: () => {
    openMatrix(get(theme), packageJson.author.name);

    return "Wake up, Neo...";
  },
  trex: () => {
    const { yellow, background } = get(theme);

    openTrex(yellow, background, (score, hi) => {
      history.update((entries) => {
        const last = entries[entries.length - 1];
        const output = `Game Over! Score: ${score} | HI: ${hi}`;

        return last?.command === "trex"
          ? [...entries.slice(0, -1), { ...last, outputs: [...last.outputs, output] }]
          : [...entries, { command: "trex", outputs: [output] }];
      });
    });

    return "Starting trex... (Esc, × or click outside to close)";
  },
  exit: () => {
    return "Please close the tab to exit.";
  },
  curl: async (args: string[]) => {
    if (args.length === 0) {
      return "curl: no URL provided";
    }

    const url = args[0];

    try {
      const response = await fetch(url);
      const data = await response.text();

      return data;
    } catch (error) {
      return `curl: could not fetch URL ${url}. Details: ${error}`;
    }
  },
  banner: () => `
██╗  ██╗██╗██╗██╗
██║  ██║██║██║██║
███████║██║██║██║
██╔══██║██║██║╚═╝
██║  ██║██║██║██╗
╚═╝  ╚═╝╚═╝╚═╝╚═╝

- Who am I?

This is ${config.name}. A ${config.title}.👨‍💻
Nice to meet you!

- How to work with this terminal?
Type 'help' to see list of available commands.
`,
  todo: (args: string[]) => {
    const usage = `Usage: todo [command] [args]

Commands:
  add <text>     Add a new todo
  ls [filter]    List todos (filter: all, completed, pending)
  done <id>      Mark todo as completed
  rm <id>        Remove a todo
  clear [completed]  Clear todos (add 'completed' to clear only completed)
  stats          Show todo statistics

Examples:
  todo add Buy groceries
  todo ls
  todo ls pending
  todo done 1
  todo rm 2
  todo clear completed`;

    if (args.length === 0) {
      return usage;
    }

    const [subCommand, ...subArgs] = args;

    switch (subCommand) {
      case "add":
        if (subArgs.length === 0) {
          return "Error: Please provide todo text. Example: todo add Buy milk";
        }
        return todoManager.add(subArgs.join(" "));

      case "ls":
      case "list":
        const filter = subArgs[0] as
          | "all"
          | "completed"
          | "pending"
          | undefined;
        if (filter && !["all", "completed", "pending"].includes(filter)) {
          return "Error: Invalid filter. Use: all, completed, or pending";
        }
        return todoManager.list(filter);

      case "done":
      case "complete":
        const completeId = parseInt(subArgs[0]);
        if (isNaN(completeId)) {
          return "Error: Please provide a valid todo ID number";
        }
        return todoManager.complete(completeId);

      case "rm":
      case "remove":
      case "delete":
        const removeId = parseInt(subArgs[0]);
        if (isNaN(removeId)) {
          return "Error: Please provide a valid todo ID number";
        }
        return todoManager.remove(removeId);

      case "clear":
        const onlyCompleted = subArgs[0] === "completed";
        return todoManager.clear(onlyCompleted);

      case "stats":
        return todoManager.stats();

      default:
        return `Unknown todo command: ${subCommand}\n\n${usage}`;
    }
  },
  calc: (args: string[]) => {
    const usage = `Usage: calc <expression>

Examples:
  calc 2+2
  calc (3 + 4) * 2 - 1
  calc 100 / 7

Supported: + - * / % and parentheses.`;

    if (args.length === 0) {
      return usage;
    }

    const expr = args.join(" ").trim();
    if (expr === "") {
      return usage;
    }

    try {
      const result = evaluate(expr);
      return result.toString();
    } catch (e) {
      if (e instanceof CalcError) {
        return e.message;
      }
      return `error: ${(e as Error).message}`;
    }
  },
  convert: (args: string[]) => {
    const usage = `Usage: convert <value> <from> to <to>

Examples:
  convert 100 km to mi
  convert 0 C to F
  convert 1 GiB to MiB

Supported units:
${listSupportedUnits()}`;

    if (args.length === 0) {
      return usage;
    }
    if (args.length !== 4 || args[2] !== "to") {
      return usage;
    }

    const value = Number(args[0]);
    if (Number.isNaN(value)) {
      return `error: '${args[0]}' is not a valid number`;
    }

    const result = convert(value, args[1], args[3]);
    if (!result.ok) {
      return result.error;
    }
    return `${value} ${result.fromUnit} = ${result.value} ${result.toUnit}`;
  },
};
