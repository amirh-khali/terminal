# [amirh-khali.github.io](https://amirh-khali.github.io)

My personal site: a recruiter-friendly homepage with a live terminal sitting on it.
Type in the small window on the homepage, or open the [full-screen terminal](https://amirh-khali.github.io/terminal).

Built on [m4tt72/terminal](https://github.com/m4tt72/terminal) with Svelte 4, TypeScript, Vite and Tailwind CSS.
Want one like it? See [Make it yours](#make-it-yours): you only edit two JSON files.

![Homepage](docs/screenshot.png)

## What's on it

- **Homepage** built from `resume.json`: experience timeline, skills, side projects, education and awards, and a printable [resume page](https://amirh-khali.github.io/resume.html).
- **A macOS-style terminal window** on the homepage. Close, minimize to the dock, or go full screen. It types a short intro, then hands over to you.
- **Full-screen terminal** at `/terminal`. Press Esc or the green button to shrink it back.
- **`theme set <name>` repaints the whole site** from any of the 227 terminal themes, and the terminal keeps its own window. The sun/moon button brings back the default light or dark design.
- **Commands and easter eggs**: `git log` and `git status` read the resume like a repository, plus `uptime`, `neofetch`, `cowsay`, `weather`, `matrix`, a `trex` game, and `fuck` to fix your last typo. Type `help` for the full list.

![Dracula theme](docs/screenshot-dracula.png)
![trex](docs/trex-screenshot.png)

## Quick start

```bash
npm install
npm run dev       # http://localhost:3000
```

## Testing

```bash
npm run check     # svelte-check
npm run test      # unit and component tests (Vitest)
npm run test:e2e  # end-to-end tests (Playwright)
```

## Deploying

```bash
npm run build     # static site in dist/
npm run preview
```

Pushing to `master` builds the site and publishes it to the `gh-pages` branch, which GitHub Pages serves (`.github/workflows/gh-pages.yml`).
The build also writes `terminal/index.html` and `404.html`, so `/terminal` works without server rewrites.

## Make it yours

Everything personal lives in two files, so a fork needs no code changes.

1. **Fork** this repo, and name the fork `<your-user>.github.io` to serve it from your root address.
2. **`resume.json`**: your [JSON Resume](https://jsonresume.org/schema). It drives the homepage, the resume page, the page title and the terminal commands. Extra fields the site understands:
   - `basics.image`: your photo
   - `work[].image`: company logo
   - `projects[].image`: project screenshot
   - `awards[].icon`: icon name from `public/icons`
   - `education[].teaching`: list shown under "Show more"

   Image paths are relative to `public/`.
3. **`config.json`**: the site copy and the terminal setup:

   | Key | What it does |
   | --- | --- |
   | `homepage` | `false` keeps the plain full-screen terminal on every address |
   | `theme` | Default terminal theme (any name from `themes.json`) |
   | `site.owner` | Name in the top bar, and who types the terminal intro |
   | `site.lead` | Optional line under your name; without it, the first paragraph of `basics.summary` in `resume.json` is used |
   | `site.socials` | Which `resume.json` profiles get an icon in the hero |
   | `site.highlights` | The four facts under the hero |
   | `site.contact` | Heading and line in the contact box |
   | `site.themes` | Terminal themes that match the light and dark designs |
   | `site.intro` | Lines the homepage terminal types on first load |
   | `site.chips` | Buttons under the homepage terminal: each shows its `command`, and `label` is the tooltip |
   | `site.placeholder` | Command suggested in the homepage terminal's empty input (shown as `try: ...`; → or Tab types it), until the visitor's first command |
   | `site.hint` | Caption under the homepage terminal |
   | `site.sections` | Terminal command shown beside each section title (`work`, `skills`, `projects`, `recognition`, `contact`); clicking it runs the command in the full terminal |
   | `site.miniCommands` | Commands the homepage terminal runs itself; anything else opens the full terminal |

4. **Images**: put your photo, logos and screenshots in `public/` and point `resume.json` at them.
5. **Serving from a sub-path** (for example a repo named `terminal`): build with `vite build --base /terminal/`.

## Themes

[Here's](docs/themes) the list. Use `theme ls` and `theme set <name>`.

## License

MIT. See [LICENSE](LICENSE).
