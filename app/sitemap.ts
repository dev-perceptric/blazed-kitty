import type { MetadataRoute } from 'next';
import { SHOP, allCollectionPaths, collectionHref } from '@/lib/catalog';
import { SITE_URL } from '@/lib/site';
import { POSTS } from '@/lib/blog';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages = ['', '/about', '/faq', '/shipping', '/returns', '/contact', '/track', '/y2k-fashion', '/blog', '/privacy', '/terms', '/payment-policy', '/withdrawal'].map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now }));
  const collections = allCollectionPaths().map((c) => ({ url: `${SITE_URL}${collectionHref(c.slug, c.dept)}`, lastModified: now, changeFrequency: 'daily' as const }));
  const products = SHOP.map((p) => ({ url: `${SITE_URL}/product/${p.slug}`, lastModified: now }));
  const posts = POSTS.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: new Date(`${p.date}T12:00:00Z`) }));
  return [...pages, ...posts, ...collections, ...products];
}
