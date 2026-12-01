// Blog posts for /blog. Written in content/blog/*.md and turned into lib/blog.json by scripts/build_blog.py.
import POSTS_JSON from './blog.json';

export interface BlogFaq { q: string; a: string; html: string }
export interface BlogPost {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  keyword: string;
  category: string;
  excerpt: string;
  date: string;
  hero: string;
  heroAlt: string;
  html: string;
  shop: string[];
  collections: { label: string; href: string }[];
  faq: BlogFaq[];
  related: string[];
  minutes: number;
}

export const POSTS = POSTS_JSON as BlogPost[];
export const BLOG_CATEGORIES = ['Y2K Basics', 'Style Guides', 'Shop the Look', 'Hair & Beauty', 'Culture'] as const;

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug);
export const categorySlug = (c: string) => c.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const categoryFromSlug = (s?: string) => BLOG_CATEGORIES.find((c) => categorySlug(c) === s);
export const formatDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
