/**
 * The resume: one page, in Jake's format. `npm run make:resume` typesets this file with LaTeX, and /resume shows
 * the same words. Counts were taken from the repositories in December 2026.
 */
export interface Job {
  title: string;
  place: string;
  sub: string;
  when: string;
  points: string[];
}
export interface ResumeProject {
  name: string;
  tools: string;
  when: string;
  href?: string;
  points: string[];
}

export const education: Job[] = [
  {
    title: 'The University of Texas at Dallas',
    place: 'Richardson, TX',
    sub: 'Bachelor of Science in Computer Science',
    when: 'Expected May 2028',
    points: ['Coursework: Data Structures & Algorithms, Software Engineering, Computer Architecture, Discrete Math'],
  },
];

export const experience: Job[] = [
  {
    title: 'AI/Computer Vision Extern',
    when: 'Jan. 2026 – Mar. 2026',
    sub: 'Outamation',
    place: 'Dallas, TX',
    points: [
      'Built a Python pipeline that extracts fields from mortgage loan PDFs with OpenCV, PyMuPDF and LlamaIndex, reaching 95% accuracy and cutting manual review time by 75%',
      'Maintained a Pytest suite that validates financial-field parsing and catches regressions across document edge cases',
    ],
  },
  {
    title: 'AI/ML Research Trainee',
    when: 'Jul. 2025 – Aug. 2025',
    sub: 'Computing Research Association',
    place: 'Remote',
    points: [
      'Fine-tuned PyTorch vision and NLP models, reducing character error rate by 18% on noisy test benchmarks',
      'Built OCR preprocessing that recovers clean, machine-readable text from low-quality scans and photographs',
    ],
  },
];

export const resumeProjects: ResumeProject[] = [
  {
    name: 'Tax Shoebox',
    tools: 'TypeScript, Next.js, Supabase, PostgreSQL, Claude API',
    when: 'Jul. 2026 – Present',
    href: 'https://github.com/aashwatSingh/tax-shoebox-app',
    points: [
      'Built an expense tracker for freelancers on PostgreSQL with 11 migrations, 4 Edge Functions and row-level security',
      'Designed a vendor cache that is checked before the LLM; in a benchmark that replayed 58,167 real card purchases, up to 87.8% needed no AI call',
    ],
  },
  {
    name: 'WalkThru (HackUTD)',
    tools: 'React, Supabase, PostgreSQL, NVIDIA Nemotron',
    when: 'Nov. 2026',
    href: 'https://github.com/aashwatSingh/Walkthru-HackUTD',
    points: [
      'Led a team of four building dorm move-in and move-out inspections, where a tool-calling AI agent compares the photos, code works out the fee and a person approves it',
      'Secured records with SHA-256 fingerprints, an append-only audit chain and admin MFA; 300+ CI checks',
    ],
  },
  {
    name: 'LineCheck',
    tools: 'Python, PyMuPDF, Pytest',
    when: 'Dec. 2026',
    href: 'https://github.com/aashwatSingh/linecheck',
    points: [
      'Built a verifier that checks every number an AI cites from a tax return against the printed page, then recomputes it',
      'Stopped 13 of 13 wrong numbers in a scripted 25-attempt run on synthetic returns, backed by 109 tests',
    ],
  },
  {
    name: 'Resurvey',
    tools: 'Python, GeoJSON, JavaScript, Pytest',
    when: 'Dec. 2026',
    href: 'https://github.com/aashwatSingh/resurvey',
    points: [
      'Built a checker that compares road surveys with paving records and flags scores a person should review',
      'Flagged 116 of 148 scores that reviewers in Brookline, MA changed by hand (tuned on that town); 255 tests',
    ],
  },
  {
    name: 'Songbox',
    tools: 'Python, FastAPI, PostgreSQL, PyTorch, Next.js',
    when: 'Aug. 2026 – Dec. 2026',
    href: 'https://github.com/aashwatSingh/songbox',
    points: [
      'Built an audio ML pipeline (Demucs, Whisper, CREPE) that separates vocals, times each lyric and scores live pitch',
      'Isolated accounts with row-level security and revocable server-side sessions, backed by 249 backend tests',
    ],
  },
];

export const leadership: Job[] = [
  {
    title: 'Lead Researcher',
    when: 'Jan. 2025 – Dec. 2025',
    sub: 'Web3 Acceleration Association',
    place: 'Lubbock, TX',
    points: ['Directed a student analysis of 100+ on-chain transactions; co-authored and presented the resulting paper'],
  },
];
export const award: ResumeProject = { name: 'Best Hack for Beginners, HackWesTX VI', tools: 'Node.js and MongoDB backend, team of four', when: 'Sep. 2025', points: [] };

export const skills: [string, string][] = [
  ['Languages', 'Python, TypeScript, JavaScript, SQL, Java, C++'],
  ['Frameworks', 'FastAPI, Node.js, React, Next.js, PyTorch, Pytest, Playwright'],
  ['Data & Infrastructure', 'PostgreSQL, Supabase, Redis, MongoDB, Docker, GitHub Actions, Git'],
  ['AI', 'LLM integration (Claude, Gemini, Nemotron), eval design, document extraction, OCR, LlamaIndex, Claude Code'],
];
