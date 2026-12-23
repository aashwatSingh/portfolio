import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Demo } from '@/components/Demo';
import { PageHeader } from '@/components/PageHeader';
import { projectBySlug, projects } from '@/content/projects';
import styles from './page.module.css';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = projectBySlug((await params).slug);
  return p ? { title: p.name, description: p.line, alternates: { canonical: `/work/${p.slug}` } } : {};
}

export default async function WorkPage({ params }: Props) {
  const p = projectBySlug((await params).slug);
  if (!p) notFound();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];

  return (
    <article>
      <PageHeader
        path={`/work/${p.slug}`}
        aside={p.when}
        title={p.name}
        actions={
          <>
            <a className="btn btn-primary" href={p.repo}>Source</a>
            {p.live && <a className="btn" href={p.live}>Full demo</a>}
          </>
        }
      >
        <p className={styles.line}>{p.line}</p>
        {p.team && <p>{p.team}</p>}
      </PageHeader>

      <div className={`wrap ${styles.demo}`}>
        <Demo slug={p.slug} name={p.name} tryIt={p.tryIt} />
      </div>

      <div className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">How it works</h2>
        <ol className={styles.how}>
          {p.how.map((step, i) => (
            <li key={step.title}>
              <span className="label" aria-hidden="true">{i + 1}</span>
              <h3 className="display title-small">{step.title}</h3>
              <p className="muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">Measured</h2>
        <ul className={styles.numbers}>
          {p.numbers.map((n) => (
            <li key={n.value}>
              <p className={`figure ${styles.value}`}>{n.value}</p>
              <p className="muted">{n.text} <a className="link" href={n.source}>Where this comes from</a></p>
            </li>
          ))}
        </ul>
      </div>

      <div className={`wrap section ${styles.columns}`}>
        <h2 className="display title-section">Limits</h2>
        <div>
          <ul className={styles.limits}>
            {p.limits.map((l) => <li key={l}>{l}</li>)}
          </ul>
          <p className={`label ${styles.stack}`}>{p.stack.join(' / ')}</p>
        </div>
      </div>

      <nav className="wrap section" aria-label="Next project">
        <p className="label path"><span>Next</span><span>{next.when}</span></p>
        <p className={`display title-page ${styles.next}`}>
          <Link href={`/work/${next.slug}`} className="glitch-host">
            <span className="glitch" data-text={next.name}>{next.name}</span>
          </Link>
        </p>
      </nav>
    </article>
  );
}
