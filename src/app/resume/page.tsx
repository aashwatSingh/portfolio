import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { award, education, experience, type Job, leadership, type ResumeProject, resumeProjects, skills } from '@/content/resume';
import { site } from '@/content/site';
import styles from './page.module.css';

/** Latin Modern is what the PDF is set in, so the page and the download look alike. */
const roman = localFont({
  src: [
    { path: '../../fonts/latin-modern-regular.woff2', weight: '400', style: 'normal' },
    { path: '../../fonts/latin-modern-italic.woff2', weight: '400', style: 'italic' },
    { path: '../../fonts/latin-modern-bold.woff2', weight: '700', style: 'normal' },
  ],
  adjustFontFallback: 'Times New Roman',
});
const caps = localFont({ src: '../../fonts/latin-modern-caps.woff2', adjustFontFallback: 'Times New Roman' });

export const metadata: Metadata = {
  title: 'Resume',
  description: `The resume of ${site.name}, on one page: education, experience, projects and skills.`,
  alternates: { canonical: '/resume' },
};

const short = (url: string) => url.replace(/^https:\/\/(www\.)?/, '');
const Points = ({ points }: { points: string[] }) => points.length > 0 && <ul>{points.map((p) => <li key={p}>{p}</li>)}</ul>;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className={caps.className}>{title}</h2>{children}</section>;
}
function JobEntry({ job, school }: { job: Job; school?: boolean }) {
  return (
    <article>
      <div className={styles.row}><h3>{job.title}</h3><p>{school ? job.place : job.when}</p></div>
      <div className={`${styles.row} ${styles.sub}`}><p>{job.sub}</p><p>{school ? job.when : job.place}</p></div>
      <Points points={job.points} />
    </article>
  );
}
function ProjectEntry({ project: p }: { project: ResumeProject }) {
  return (
    <article>
      <div className={styles.row}>
        <h3>{p.href ? <a href={p.href}>{p.name}</a> : p.name} <span>| <em>{p.tools}</em></span></h3>
        <p>{p.when}</p>
      </div>
      <Points points={p.points} />
    </article>
  );
}

export default function Resume() {
  return (
    <>
      <div className="no-print">
        <PageHeader path="/resume" aside="December 2026" title="Resume" actions={<a className="btn btn-primary" href="/aashwat-singh-resume.pdf" download>Download PDF</a>}>
          <p>One page. The PDF is ready to print or attach, and has my email address.</p>
        </PageHeader>
      </div>
      <div className={`wrap ${styles.outer}`}>
        <div className={`paper ${roman.className} ${styles.sheet}`}>
          <header>
            <p className={styles.name}>{site.name}</p>
            <p className={styles.contact}>
              <span>Frisco, TX</span>
              <a href={site.linkedin}>{short(site.linkedin)}</a>
              <a href={site.github}>{short(site.github)}</a>
              <a href={site.url}>{short(site.url)}</a>
            </p>
          </header>
          <Section title="Education">{education.map((e) => <JobEntry key={e.title} job={e} school />)}</Section>
          <Section title="Experience">{experience.map((e) => <JobEntry key={e.title} job={e} />)}</Section>
          <Section title="Projects">{resumeProjects.map((p) => <ProjectEntry key={p.name} project={p} />)}</Section>
          <Section title="Leadership & Awards">
            {leadership.map((e) => <JobEntry key={e.title} job={e} />)}
            <ProjectEntry project={award} />
          </Section>
          <Section title="Technical Skills">
            <ul className={styles.skills}>{skills.map(([name, list]) => <li key={name}><b>{name}</b>: {list}</li>)}</ul>
          </Section>
        </div>
      </div>
    </>
  );
}
