import type { MetadataRoute } from 'next';
import { projects } from '@/content/projects';
import { siteUrl } from '@/content/site';

export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/shwat-ui', '/about', '/resume', ...projects.map((p) => `/work/${p.slug}`)].map((path) => ({ url: `${siteUrl}${path}` }));
}
