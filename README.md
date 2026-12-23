# Portfolio

**[aashwat-singh.vercel.app](https://aashwat-singh.vercel.app)**

![The top of the home page: my name in wide type over black and violet liquid metal](public/social.png)

My portfolio: six products with a demo of each built into the page, how I made the SHWAT UI skill, and my resume.

Next.js 16, React 19 and TypeScript, exported as static files and hosted on Vercel. Styled with SHWAT UI in plain
CSS. There is no server, database or tracking.

```bash
npm install
npm run dev
```

## Where things are

| | |
| --- | --- |
| `src/content/` | Everything the site says. Change the words here, never in a component |
| `src/demos/` | One component per demo. Each is downloaded only when it's opened |
| `src/lib/` | The logic behind the demos, ported from the original projects |
| `src/data/` | The data LineCheck and Resurvey run on |
| `resume/` | The resume in LaTeX |
| `public/` | Photos, share image, resume PDF |

## The demos run the real logic

`src/lib/linecheck.ts`, `resurvey.ts` and `amended.ts` are TypeScript ports of the Python projects. `tests/fixtures/` holds
the Python code's own answers, and the unit tests compare the two: 295 answers for LineCheck, all 1,078 streets for
Resurvey, and several hundred rule pairs for Amended. Tax Shoebox's vendor rule and Songbox's pitch detector are copied
from those projects.

What isn't real is labeled on the page: WalkThru's review answers are written ahead of time, and Tax Shoebox asks you to
choose the line where the app would ask Claude.

To refresh the data after one of those projects changes, clone `amended`, `linecheck` and `resurvey` into one folder:

```bash
pip install pymupdf
python scripts/export-demo-data.py path/to/that/folder
```

## Checks

| Command | What it checks |
| --- | --- |
| `npm run lint` and `npm run typecheck` | Code style and types |
| `npm test` | The ports against the originals, and the contrast of every color in both themes |
| `npm run build` then `npm run test:e2e` | Every page and demo in a real browser, under the real security headers. `E2E_BROWSER` picks `chromium`, `firefox` or `webkit` (Safari) |

GitHub Actions runs all of them on every push, in all three browsers.

## Editing the resume

Change `src/content/resume.ts`. The page updates by itself, and this rebuilds the PDF in Jake's format from LaTeX. It
stops if the result is longer than one page.

```bash
npm run make:resume
```

It needs `pdflatex` (on Ubuntu, `apt install texlive-latex-extra texlive-fonts-recommended`). Without it, open
`resume/resume.tex` in Overleaf.

After changing the top of the home page, `npm run build && npm run make:social` retakes the share image.

The `/resume.pdf`, `/projects` and `/play` redirects in `vercel.json` are for links to my previous portfolio, whose
address forwards here.

See [SECURITY.md](SECURITY.md) for how the site is locked down. Fonts are Archivo, JetBrains Mono and Instrument Serif
under the SIL Open Font License, and Latin Modern under the GUST Font License (`src/fonts/`). The resume template is
[Jake Gutierrez's](https://github.com/jakegut/resume), under the MIT License.

Built with [Claude Code](https://claude.com/claude-code).
