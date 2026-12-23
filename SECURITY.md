# Security

The site is a folder of static files. There is no server code, database, login, form, cookie, API key or environment
secret, so most ways of attacking a website have nothing to act on. What's left is covered here.

| Risk | What stops it |
| --- | --- |
| Someone else's script runs on the page | `Content-Security-Policy` allows scripts, styles, fonts, images and requests from this site only, with no `unsafe-inline` or `unsafe-eval`. Next.js writes inline scripts, so `scripts/externalize-inline-scripts.mjs` moves them into files after each build, and stops the build if one is left |
| The page is put in a frame to steal clicks | `frame-ancestors 'none'` and `X-Frame-Options: DENY` |
| The connection is downgraded | `Strict-Transport-Security` for two years |
| A file is read as the wrong type | `X-Content-Type-Options: nosniff` |
| The microphone is misused | `Permissions-Policy` turns off the camera, location and the rest. The microphone is allowed for Songbox only, after a click and the browser's own prompt. Audio is measured in the page and never recorded or sent |
| Text typed into a demo is run as code | React escapes it, nothing uses `dangerouslySetInnerHTML`, and no input leaves the page |
| A dependency is compromised | Three runtime dependencies with exact versions and a lockfile, `npm ci`, an audit in CI, weekly Dependabot updates, and CI actions pinned to a commit |
| Personal details leak | No page has an email address or phone number, and a test fails if one appears. The email address is only on the resume PDF |

The headers are in `vercel.json`. `npm run serve` sends the same ones locally, and the browser tests run under them.

Found a problem? Please message me on [LinkedIn](https://www.linkedin.com/in/aashwat-singh).
