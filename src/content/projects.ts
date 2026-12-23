export interface Project {
  slug: string;
  name: string;
  line: string;
  when: string;
  stack: string[];
  repo: string;
  live?: string;
  /** Who did what, for work that wasn't only mine. */
  team?: string;
  /** One sentence above the demo. */
  tryIt: string;
  how: { title: string; text: string }[];
  numbers: { value: string; text: string; source: string }[];
  limits: string[];
}

const gh = (repo: string, path = '') => `https://github.com/aashwatSingh/${repo}${path}`;
const live = (path: string) => `https://aashwatsingh.github.io/${path}/`;

/** The six repositories pinned on GitHub, in the same order. Every number is in the repository it links to. */
export const projects: Project[] = [
  {
    slug: 'tax-shoebox',
    name: 'Tax Shoebox',
    line: "Reads freelancers' receipts and files each one on a Schedule C tax line.",
    when: 'Jul 2026 to now',
    stack: ['TypeScript', 'Next.js', 'Supabase', 'PostgreSQL', 'Claude API'],
    repo: gh('tax-shoebox-app'),
    live: live('tax-shoebox'),
    tryIt: 'File a few merchants the way a bank statement prints them, then move one to a different line and file it again.',
    how: [
      { title: 'Read the receipt', text: 'A photo or PDF goes through OCR. A forwarded email goes through rules that only accept an amount sitting next to a label they know, and never the subtotal.' },
      { title: 'Ask the cheapest source first', text: "The user's own correction for that vendor wins. After that comes a cache shared by every user, and only then Claude." },
      { title: 'Remember the answer', text: 'A confident answer joins the shared cache, so the next receipt from that vendor costs nothing. An unsure one stays out of it.' },
      { title: 'Leave blanks blank', text: 'If the AI call fails, the category stays empty so it can be tried again. A missing line is easier to fix than a wrong one.' },
    ],
    numbers: [
      { value: '87.8%', text: 'of 58,167 real card purchases never needed Claude, at best. If Claude is unsure about 30% of vendors, that falls to 63.4%.', source: gh('tax-shoebox-app', '/tree/master/supabase/bench') },
      { value: '18%', text: 'fewer cache entries after I rewrote the rule that turns a statement line into a vendor: 7,085 instead of 8,633.', source: gh('tax-shoebox-app', '/tree/master/supabase/bench') },
    ],
    limits: [
      'The backend is built and tested, but it has no public deployment. The full demo is the real front end with sample data.',
      "The benchmark uses a city government's purchases. A freelancer's would look different.",
      "What Claude costs, and how often it's right, hasn't been measured yet.",
    ],
  },
  {
    slug: 'songbox',
    name: 'Songbox',
    line: 'Turns a song into a karaoke track with separated vocals, word-timed lyrics and live pitch scoring.',
    when: 'Aug to Dec 2026',
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'PyTorch', 'Next.js'],
    repo: gh('songbox'),
    tryIt: 'Press play, then sing into your mic or drag on the pitch lane. The tune is made up, and nothing you sing leaves your browser.',
    how: [
      { title: 'Check the rights', text: 'Every upload is fingerprinted, then passes or waits for a person. Nothing reaches a GPU without a pass.' },
      { title: 'Split the song', text: 'Demucs separates the vocals, drums, bass and everything else, so each has its own volume in the player.' },
      { title: 'Time the words', text: 'Whisper transcribes the vocals on their own. For English songs, wav2vec2 then finds where each word starts and ends.' },
      { title: 'Follow the pitch', text: "CREPE traces the singer's pitch. The player scores your mic against it and leaves out any moment it can't hear you clearly." },
    ],
    numbers: [
      { value: '249', text: "backend tests, including one that signs up two accounts and checks that one can't see the other's tracks.", source: gh('songbox') },
      { value: '18.4%', text: 'of words are still wrong, missing or invented, across 2,188 words in seven test songs.', source: gh('songbox', '/blob/master/docs/BENCHMARKS.md') },
    ],
    limits: [
      "It runs on your own machine with Docker Compose. There's no hosted version.",
      'Scoring has never been tested with a real microphone picking up real speakers.',
    ],
  },
  {
    slug: 'walkthru',
    name: 'WalkThru',
    line: 'Dorm move-in and move-out inspections, where an AI agent compares the photos before housing does.',
    when: 'Nov 2026',
    stack: ['React', 'Supabase', 'PostgreSQL', 'NVIDIA Nemotron'],
    repo: gh('Walkthru-HackUTD'),
    live: live('walkthru-hackutd'),
    team: 'A HackUTD project. I led the team of four and was its lead developer.',
    tryIt: 'Drag across the photo, run the review, then change one byte of the picture and check its fingerprint again.',
    how: [
      { title: 'Photograph every item', text: "A QR code on the door opens a checklist on the student's phone. There's no app to install." },
      { title: 'Fingerprint the photo', text: 'The server downloads each stored photo and computes its SHA-256 itself, because a fingerprint sent by a browser could be made up.' },
      { title: 'Let the agent compare', text: 'A Nemotron model plans the review, calling tools to compare photos and pull dispute evidence within a step limit and a time limit. Code fills in any pair it skipped and works out the fee.' },
      { title: 'Leave the decision to a person', text: "The agent only suggests. Housing approves or rejects each charge, and the student can dispute it." },
    ],
    numbers: [
      { value: '137', text: 'attacks and must-work flows run against the database rules, including backdated photos and tampered records.', source: gh('Walkthru-HackUTD', '#tests') },
      { value: '97', text: "browser checks, run under the app's production security headers.", source: gh('Walkthru-HackUTD', '#tests') },
    ],
    limits: [
      'This demo has no server, so its review answers are written ahead of time. The agent itself is in the repository.',
      'The room photos are AI-generated stand-ins.',
    ],
  },
  {
    slug: 'amended',
    name: 'Amended',
    line: 'Compares two editions of an insurance coverage policy and shows which checklist items broke.',
    when: 'Dec 2026',
    stack: ['Python', 'PyMuPDF', 'Pytest'],
    repo: gh('amended'),
    live: live('amended'),
    tryIt: 'Pick a rule from a real North Carolina Medicaid policy, then rewrite the new edition and watch the verdict change.',
    how: [
      { title: 'Read both PDFs', text: 'Each edition becomes a list of numbered rules, using indents, fonts and list markers. Headers and footers are dropped.' },
      { title: 'Pair old rules with new ones', text: 'Exact matches go first. The rest are paired by the uncommon words they share, with a preference for the same section.' },
      { title: 'Compare what matters', text: 'Numbers with their units, billing codes, the word "not", and "must" against "should" or "may". Any other difference is only a rewording.' },
      { title: 'Check the checklist again', text: 'Each item comes back as holds, moved, read again, edit or no match, with the page number in both editions.' },
    ],
    numbers: [
      { value: '66 of 70', text: "changes in the payor's own change log were found, on a policy the matching was never tuned on.", source: gh('amended', '#how-often-it-is-right') },
      { value: '4', text: "mistakes found in the payor's own document, each one checked against the page. One is a billing code with two digits swapped.", source: gh('amended', '#how-often-it-is-right') },
    ],
    limits: [
      "It reads North Carolina Medicaid's layout, and only two policies have been tested.",
      "On the policy it wasn't tuned on, about one changed rule in twenty is paired wrongly.",
      'A reworded rule still needs a person to read it.',
    ],
  },
  {
    slug: 'linecheck',
    name: 'LineCheck',
    line: 'Checks every number an AI pulls from a tax return against the page it cites.',
    when: 'Dec 2026',
    stack: ['Python', 'PyMuPDF', 'Pytest'],
    repo: gh('linecheck'),
    live: live('linecheck'),
    tryIt: 'Step through five attempts at each question, or change a cited number and see which check catches it.',
    how: [
      { title: 'Open the page it cites', text: 'The form, tax year and version are read from the page itself. File names are never trusted.' },
      { title: 'Check the line', text: 'It has to be the right form and year, the current version, a line the question needs, and the number actually printed there.' },
      { title: 'Work it out again', text: 'Plain code re-derives the answer from the source forms. For a loss carryover, that means running the IRS worksheet.' },
      { title: 'Retry, then hand over', text: 'One failed check holds the number back. After five failed attempts, the question goes to a person.' },
    ],
    numbers: [
      { value: '13 of 13', text: 'wrong numbers were stopped in a scripted run of 25 attempts at five questions.', source: gh('linecheck', '#the-demo-set') },
      { value: '3', text: 'right numbers were held back too, because they came with no citation.', source: gh('linecheck', '#the-demo-set') },
    ],
    limits: [
      'The attempts are scripted to copy known failure modes. They show what the checks catch, and say nothing about any one model.',
      'The clients and returns are invented, with clean PDFs. Scans would need OCR first.',
    ],
  },
  {
    slug: 'resurvey',
    name: 'Resurvey',
    line: "Checks a city's new road survey against its paving records and flags the scores a person should review.",
    when: 'Dec 2026',
    stack: ['Python', 'GeoJSON', 'Pytest', 'JavaScript'],
    repo: gh('resurvey'),
    live: live('resurvey'),
    tryIt: 'Move a threshold and all 1,078 rated streets in Brookline, Massachusetts are checked again. Pick a street to see why it was flagged.',
    how: [
      { title: 'Compare two surveys', text: 'Roads lose a point or two a year. A street that got better needs a reason, and so does one that fell too fast.' },
      { title: 'Look for the reason', text: "The town's work record is searched for paving that would explain the change." },
      { title: 'Sort what is left', text: 'Dated paving after the survey settles a score by itself. Every other flagged street goes to a person as a data anomaly or an unclear record.' },
      { title: 'Put a price on it', text: "Each flagged street carries the repair dollars that hang on the answer, using the town's own cost table." },
    ],
    numbers: [
      { value: '116 of 148', text: "scores the town's reviewers changed by hand were in Resurvey's queue. Without the check that probably copies their own filter, it's 91.", source: gh('resurvey', '#what-it-finds') },
      { value: '18 of 18', text: "scores it settled without a person match the town's final column.", source: gh('resurvey', '#what-it-finds') },
    ],
    limits: [
      'The thresholds were tuned on Brookline and are scored on Brookline. A second town with reviewed data would test them properly.',
      "It's an independent prototype, not affiliated with Brookline or its survey company.",
    ],
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);

/** Other work worth a line. */
export const more = [
  {
    name: 'ProjectForge',
    when: 'Aug to Dec 2026',
    text: 'A project management app by a team of six, for a software engineering class. I built the tasks, membership and collaboration features. FastAPI, React and PostgreSQL.',
    link: { href: gh('ProjectForge-Personal'), label: 'Source' },
  },
  {
    name: 'Immigreat',
    when: 'Jan 2026',
    text: 'A visa finder and case tracker on the Gemini API. The tracker looks a case up with Google Search instead of guessing.',
    link: { href: 'https://www.linkedin.com/posts/aashwat-singh_immigreat-path-to-the-usa-activity-7418075679902179328-m_b_', label: 'Post' },
  },
  {
    name: 'Wash Buddy',
    when: 'Sep 2025',
    text: 'An app that uses AI to help people do their laundry, built by a team of four in a weekend. It won Best Hack for Beginners at HackWesTX VI. I worked on the Node.js and MongoDB backend.',
    link: { href: 'https://www.linkedin.com/posts/aashwat-singh_last-week-me-and-my-team-won-hackwesttx-for-activity-7375606592739733505-Gl8L', label: 'Post' },
  },
];
