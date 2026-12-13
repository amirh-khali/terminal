# [My Personal Terminal](https://amirh-khali.github.io/terminal)

A terminal style website that shows my projects, resume, contact infos and contains some basic terminal commands and easter eggs :D
Built on [m4tt72/terminal](https://github.com/m4tt72/terminal) (Svelte 4, TypeScript, Vite, Tailwind CSS).
Want your own? See [Fork it and make it yours](#fork-it-and-make-it-yours).

![screenshot](/docs/screenshot.jpg)
![trex-screenshot](/docs/trex-screenshot.png)

## Quick Start

```bash
npm install
npm run dev       # http://localhost:3000
```

To develop against a local copy of the website's `resume.json`:

```bash
VITE_RESUME_URL=http://localhost:8080/resume.json npm run dev
```

## Building and deploying

```bash
npm run build     # static site in dist/, served under /terminal/
npm run preview
```

Pushing to `master` deploys `dist/` to GitHub Pages (`.github/workflows/gh-pages.yml`).

## Testing

```bash
npm run check     # svelte-check
npm run test      # unit + component tests (Vitest)
npm run test:e2e  # end-to-end tests (Playwright)
```

## Configuration

Everything personal lives in two files: `config.json` and the `author` block of `package.json`.

```jsonc
{
  "name": "Amirhossein Ahmadi",          // banner
  "title": "Software Engineer",          // banner
  "resumeUrl": "https://amirh-khali.github.io/resume.json",      // JSON Resume data (git, uptime)
  "resumePageUrl": "https://amirh-khali.github.io/resume.html",  // what `resume` opens
  "social": {
    "instagram": "khaaliofficial",
    "github": "AmirH-KHALI",             // also used by `projects`
    "linkedin": "dloneswordsman",
    "telegram": "DLoneSwordsman"
  },
  "theme": "amirh",                      // default theme, any name from themes.json
  "border": true
}
```

## Use your own resume data

Commands that talk about you read a [JSON Resume](https://jsonresume.org/schema) document.
Out of the box they use the sample data in `public/resume.example.json` ("Jane Doe"), so the terminal works offline and in fresh forks.

Point `resumeUrl` in `config.json` at your own document:

```json
{
  "resumeUrl": "https://gist.githubusercontent.com/<user>/<gist-id>/raw/resume.json"
}
```

- **GitHub Gist**: create a gist named `resume.json` and use its raw URL (drop the commit hash from the URL to always get the latest revision). This is also what the [JSON Resume registry](https://jsonresume.org/getting-started) uses.
- **Your own site**: publish `resume.json` next to your website, e.g. `https://you.github.io/resume.json`. The server must allow cross-origin requests (GitHub Pages does).
- **Local file**: replace `public/resume.example.json` with your data and leave `resumeUrl` empty.

For local development you can override the URL without touching `config.json`:

```bash
VITE_RESUME_URL=http://localhost:8080/resume.json npm run dev
```

The document is fetched once per page load. If it can't be loaded, the bundled example is used instead.

## Fork it and make it yours

1. **Fork** this repo.
2. **`config.json`**: set your `name`, `title`, `social` handles, `theme` and `resumeUrl` (see above).
3. **`resumePageUrl`**: link to your resume page or PDF.
4. **`package.json`**: update `author` (`name`, `email`, `url`), used by `email`, `neofetch`, `matrix` and `home`,
   and `repository.url`, used by `repo`.
5. **`index.html`**: page title and description.
6. **`vite.config.ts`**: `base` must match the path your site is served from (`/terminal/` for a `terminal` repo on GitHub Pages).

## Themes

[Here's](/docs/themes) a list of available themes. Switch with `theme ls` and `theme set <name>`.

## Available Commands

Type `help` to see all available commands.

## License

MIT License - see [LICENSE](LICENSE) for details
