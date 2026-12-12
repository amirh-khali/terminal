# [My Personal Terminal](https://amirh-khali.github.io/terminal)

A terminal style website that shows my projects, resume, contact infos and contains some basic terminal commands and easter eggs :D
Want your own? See [Fork it and make it yours](#fork-it-and-make-it-yours).

![screenshot](/docs/screenshot.jpg)
![trex-screenshot](/docs/trex-screenshot.png)

## Quick Start

1. Install dependencies:

```bash
yarn install
```

2. Build the project:

```bash
yarn build
```

3. Run the server:

```bash
yarn start
```

## Local development

```bash
yarn install
yarn dev          # http://localhost:3000
```

The terminal runs on its own. Resume data is fetched from `resumeUrl` in `config.json`; if that
can't be reached (offline, or a fresh fork), it falls back to the bundled
[`public/resume.example.json`](public/resume.example.json).

To develop against a local copy of the website's `resume.json` instead:

```bash
NEXT_PUBLIC_RESUME_URL=http://localhost:8080/resume.json yarn dev
```

(the server hosting that file must send `Access-Control-Allow-Origin`; GitHub Pages does).

## Configuration

Everything personal lives in two files: `config.json` and the `author` block of `package.json`.

```jsonc
{
  "name": "Amirhossein Ahmadi",          // banner + page title
  "title": "Software Engineer",          // banner
  "resumeUrl": "https://amirh-khali.github.io/resume.json",      // JSON Resume data (uptime, ...)
  "resumePageUrl": "https://amirh-khali.github.io/resume.html",  // what `resume` opens
  "social": {
    "instagram": "khaaliofficial",
    "github": "AmirH-KHALI",             // also used by `projects`
    "linkedin": "dloneswordsman",
    "telegram": "DLoneSwordsman"
  },
  "theme": "amirh",                      // any name from themes.json
  "border": true
}
```

## Fork it and make it yours

1. **Fork** this repo.
2. **`config.json`**: set your `name`, `title`, `social` handles and `theme`.
3. **Resume data**: write your resume in the [JSON Resume](https://jsonresume.org/schema) format
   (start from `public/resume.example.json`) and point `resumeUrl` at it. Any of these works:
   - a raw GitHub Gist URL,
   - a file on your own site (like `resume.json` on my website),
   - or keep it in this repo as `public/resume.json` and set `"resumeUrl": "resume.json"`.
4. **`resumePageUrl`**: link to your resume page or PDF.
5. **`package.json`**: update `author` (`name`, `email`, `url`), used by `email`, `neofetch` and `home`,
   and `repository.url`, used by `repo`.
6. Deploy (e.g. GitHub Pages with `yarn export`).

Nothing else in the source needs to change.

## Themes

[Here's](/docs/themes) a list of available themes.
