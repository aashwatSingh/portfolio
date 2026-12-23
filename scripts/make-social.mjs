/** Photographs the top of the home page for link previews: public/social.png. Run `npm run build` first. */
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const server = await serve(4176);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, bypassCSP: true });
const page = await context.newPage();
await page.addInitScript(() => localStorage.setItem('liquid:gl', 'force'));
await page.goto('http://localhost:4176/', { waitUntil: 'networkidle' });
await page.addStyleTag({
  content: `header, .actions { display: none !important }
    main > section:first-child > div:last-child { padding-top: 0; padding-bottom: 56px }
    main > section:first-child { min-height: 630px }`,
});
await page.waitForTimeout(3000); // the liquid needs a moment to fade in
await page.screenshot({ path: fileURLToPath(new URL('../public/social.png', import.meta.url)) });
await browser.close();
server.close();
