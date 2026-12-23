const gh = 'https://github.com/aashwatSingh/';

export const steps = [
  { title: 'Build one site with a look of its own', text: 'The style came from a private project: black pages, violet smoke drawn on the graphics card, very wide type, and labels written like file paths.' },
  { title: 'Write the look down', text: 'I had Claude Code turn it into three files: the rules, the colors and classes, and the smoke. The rules say what each part is for, so they still make sense on a page the original never had.' },
  { title: 'Put it on finished apps', text: 'Tax Shoebox and ProjectForge wear it now. Both already had light themes and tests, and ProjectForge has color-blind palettes, so the system had to keep all of that.' },
  { title: 'Write the mistakes down too', text: 'What went wrong while porting is in the rules as a list of traps, each with its fix. The next project starts out knowing about them.' },
  { title: 'Turn the smoke to liquid', text: 'This site takes the look one step further. The smoke became black liquid metal that ripples when you move or tap, and the buttons fill like a spreading drop. Then it went back into the skill as a second option.' },
];

export const files = [
  { name: 'SKILL.md', size: '110 lines', text: 'The rules, the steps, the traps and a checklist. Claude Code reads this first.' },
  { name: 'assets/obsidian.css', size: '233 lines', text: 'Colors for both themes, type, buttons, labels and the glitch.' },
  { name: 'assets/smoke.ts', size: '196 lines', text: 'The original violet smoke. Plain WebGL with no libraries.' },
  { name: 'assets/liquid.ts', size: '267 lines', text: 'The liquid at the top of this page, also plain WebGL.' },
  { name: 'assets/LiquidBackdrop.tsx', size: '78 lines', text: 'Puts the liquid on a React page, and holds it still on a computer too slow for it.' },
  { name: 'assets/liquid.css', size: '85 lines', text: 'The shade behind the text, the chrome that follows the pointer and the buttons that fill.' },
];

export const rules = [
  ['Color', 'Black does most of the work. Violet is light, never small text. Pink means live, active or in focus, so it stays rare.'],
  ['Type', 'Archivo at its widest and heaviest for titles. JetBrains Mono for labels and controls. One line of italic serif per screen.'],
  ['Shape', 'Square corners, hairline rules and flat fills.'],
  ['Labels', 'Every page opens with its real address, numbered in menu order.'],
  ['Volume', 'Landing pages are loud. Screens people work in are quiet: no smoke, and nothing loops.'],
];

export const traps = [
  { title: 'Brackets that talk', text: 'The square brackets on buttons are drawn with CSS, and screen readers were reading them out as part of the name. Giving them empty alternative text fixed it.' },
  { title: 'The clipped last letter', text: 'Tight letter spacing makes a word’s box narrower than its last letter, so chrome text lost its right edge. A sliver of padding, cancelled by a negative margin, brings it back.' },
  { title: 'Pink that looks like an error', text: 'With pink as the signal color, red errors looked like active items. Errors moved toward coral.' },
  { title: 'Light that moves', text: 'The liquid’s bright streaks drift behind the words, so text that was readable one moment wasn’t the next. Contrast is now measured at many moments, and the shade grows with the text.' },
];

export const usedIn = [
  { name: 'Tax Shoebox', text: 'Next.js and CSS Modules, with print styles', href: 'https://aashwatsingh.github.io/tax-shoebox/' },
  { name: 'ProjectForge', text: 'React and Tailwind, with color-blind palettes', href: `${gh}ProjectForge-Personal` },
  { name: 'This site', text: 'Next.js and plain CSS, exported as static files', href: '/' },
];

type Swatch = { name: string; use: string; night: string; paper: string; min: number };
/** min is the contrast the token has to reach against the page: 4.5 for text, 3 for borders and chart fills. */
export const page = { night: '#050505', paper: '#ededed' };
export const swatches: Swatch[] = [
  { name: 'text', use: 'Titles and prose', night: '#ededed', paper: '#050505', min: 4.5 },
  { name: 'muted', use: 'Supporting text', night: '#b4b4b9', paper: '#505056', min: 4.5 },
  { name: 'faint', use: 'Labels', night: '#96969c', paper: '#5c5c63', min: 4.5 },
  { name: 'accent', use: 'Focus, active, links', night: '#ff0080', paper: '#be005f', min: 4.5 },
  { name: 'ok', use: 'Passed', night: '#3ddc97', paper: '#006842', min: 4.5 },
  { name: 'warn', use: 'Needs a look', night: '#ffb800', paper: '#7d4c00', min: 4.5 },
  { name: 'danger', use: 'Failed', night: '#ff5c6c', paper: '#ba1226', min: 4.5 },
  { name: 'line-input', use: 'Field borders', night: '#6e6e75', paper: '#76767c', min: 3 },
  { name: 'chart', use: 'Chart fill, never text', night: '#8b00ff', paper: '#7600d9', min: 3 },
];
