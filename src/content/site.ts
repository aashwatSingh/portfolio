/** Everything here is public already. No email address or phone number belongs in this repository. */
export const site = {
  name: 'Aashwat Singh',
  /** The GitHub bio, word for word. It is the only bio on the site. */
  bio: 'I build AI apps on PostgreSQL, and tools that catch what the AI gets wrong. CS at UT Dallas, May 2028. Looking for a Summer 2027 backend or AI internship',
  location: 'Frisco, Texas',
  github: 'https://github.com/aashwatSingh',
  linkedin: 'https://www.linkedin.com/in/aashwat-singh',
  /** The live address, for the resume. Empty until the site is deployed. */
  url: '',
};

/** Vercel sets this while it builds, so links in previews and the sitemap follow the real address. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = host ? `https://${host}` : 'http://localhost:4173';

/** The order here is the order in the path labels. */
export const nav = [
  { path: '/work', label: 'Work', href: '/#work' },
  { path: '/shwat-ui', label: 'SHWAT UI', href: '/shwat-ui' },
  { path: '/about', label: 'About', href: '/about' },
  { path: '/resume', label: 'Resume', href: '/resume' },
] as const;
export const indexOf = (path: string) => String(nav.findIndex((n) => path.startsWith(n.path)) + 1).padStart(2, '0');
