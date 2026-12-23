/**
 * Typesets src/content/resume.ts in Jake's resume format: resume/resume.tex, then public/aashwat-singh-resume.pdf.
 * Needs pdflatex. On Ubuntu: apt install texlive-latex-extra texlive-fonts-recommended
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { award, education, experience, leadership, resumeProjects, skills } from '../src/content/resume.ts';
import { site } from '../src/content/site.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const tex = (text) =>
  text
    .replace(/[\\&%$#_{}~^]/g, (c) => ({ '\\': '\\textbackslash{}', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' })[c] ?? `\\${c}`)
    .replace(/–/g, '--')
    .replace(/’/g, "'");
const link = (url) => `\\href{${url}}{\\underline{${tex(url.replace(/^https:\/\/(www\.)?/, ''))}}}`;
const items = (points) => (points.length ? `\\resumeItemListStart\n${points.map((p) => `  \\resumeItem{${tex(p)}}`).join('\n')}\n\\resumeItemListEnd` : '\\vspace{-11pt}');
const job = ({ title, place, sub, when, points }, school = false) =>
  `\\resumeSubheading{${tex(title)}}{${tex(school ? place : when)}}{${tex(sub)}}{${tex(school ? when : place)}}\n${items(points)}`;
const project = ({ name, tools, when, href, points }) => {
  const title = href ? `\\href{${href}}{\\textbf{${tex(name)}}}` : `\\textbf{${tex(name)}}`;
  return `\\resumeProjectHeading{${title} $|$ \\emph{${tex(tools)}}}{${tex(when)}}\n${items(points)}`;
};
const list = (entries) => `\\resumeSubHeadingListStart\n${entries.join('\n')}\n\\resumeSubHeadingListEnd`;

/** On the resume only. The site's pages leave it out, and a browser test makes sure of it. */
const EMAIL = 'aashwat.singh@gmail.com';
const contact = [`\\href{mailto:${EMAIL}}{\\underline{${tex(EMAIL)}}}`, link(site.linkedin), link(site.github), link(site.url)].join(' $|$ ');
const body = `\\begin{center}
  \\textbf{\\Huge \\scshape ${tex(site.name)}} \\\\ \\vspace{1pt}
  \\small ${contact}
\\end{center}

\\section{Education}
${list(education.map((e) => job(e, true)))}

\\section{Experience}
${list(experience.map((e) => job(e)))}

\\section{Projects}
${list(resumeProjects.map(project))}

\\section{Leadership \\& Awards}
${list([...leadership.map((e) => job(e)), project(award)])}

\\section{Technical Skills}
\\begin{itemize}[leftmargin=0.15in, label={}]
  \\small{\\item{
${skills.map(([name, text]) => `    \\textbf{${tex(name)}}{: ${tex(text)}}`).join(' \\\\\n')}
  }}
\\end{itemize}`;

mkdirSync(join(ROOT, 'resume'), { recursive: true });
const source = readFileSync(join(ROOT, 'resume/template.tex'), 'utf8').replace('%BODY%', () => body);
writeFileSync(join(ROOT, 'resume/resume.tex'), source);
const work = mkdtempSync(join(tmpdir(), 'resume-'));
const log = execFileSync('pdflatex', ['-interaction=nonstopmode', '-halt-on-error', `-output-directory=${work}`, join(ROOT, 'resume/resume.tex')], { encoding: 'utf8' });
const pages = /Output written on .*?\((\d+) page/s.exec(log.replace(/\n/g, ''))?.[1];
if (pages !== '1') throw new Error(`The resume has to fit one page. This one takes ${pages}.`);
copyFileSync(join(work, 'resume.pdf'), join(ROOT, 'public/aashwat-singh-resume.pdf'));
console.log('Wrote resume/resume.tex and public/aashwat-singh-resume.pdf, one page.');
