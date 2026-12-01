import type { Metadata } from 'next';
import Link from 'next/link';
import Crumbs from '@/components/Crumbs';
import { img, srcSet } from '@/lib/img';
import BlogLook from '@/components/BlogLook';
import { BLOG_CATEGORIES, POSTS, categoryFromSlug, categorySlug, type BlogPost } from '@/lib/blog';

export function generateMetadata({ searchParams }: { searchParams: { c?: string } }): Metadata {
  const cat = categoryFromSlug(searchParams.c);
  return {
    title: cat ? `${cat}: Y2K Blog` : 'Y2K Blog: Style Guides, Outfit Ideas and Y2K Culture',
    description: 'The BlazedKitty Y2K blog: what Y2K fashion is, outfit ideas, jeans, tops, hair, makeup, music and the story behind the early-2000s look.',
    alternates: { canonical: cat ? `/blog?c=${categorySlug(cat)}` : '/blog' },
  };
}

function Card({ post, eager }: { post: BlogPost; eager?: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`} className="tile blog-card">
      <div className="photo">
        <img src={img(post.hero, 480)} srcSet={srcSet(post.hero, [480, 768])} sizes="(max-width: 600px) 50vw, 25vw" alt="" loading={eager ? 'eager' : 'lazy'} />
      </div>
      <div className="tile-info">
        <span className="tile-kicker">{post.category}</span>
        <span className="tile-name">{post.title}</span>
        <span className="blog-ex">{post.excerpt}</span>
      </div>
    </Link>
  );
}

export default function BlogPage({ searchParams }: { searchParams: { c?: string } }) {
  const cat = categoryFromSlug(searchParams.c);
  const list = cat ? POSTS.filter((p) => p.category === cat) : POSTS;
  const featured = cat ? [] : list.slice(0, 3);
  const rest = cat ? list : list.slice(3);
  return (
    <section className="coll blog">
      <div className="wrap">
        <Crumbs items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, ...(cat ? [{ label: cat, href: `/blog?c=${categorySlug(cat)}` }] : [])]} />
        <div className="coll-head">
          <h1>{cat ?? 'The Y2K Blog'}</h1>
          <p className="coll-intro">Style guides, outfit ideas and the story behind the early-2000s look. Nine lives, zero basics.</p>
        </div>
        <nav className="chips" aria-label="Blog categories">
          <Link href="/blog" className={`chip${cat ? '' : ' is-active'}`}>All <span className="count">{POSTS.length}</span></Link>
          {BLOG_CATEGORIES.map((c) => (
            <Link key={c} href={`/blog?c=${categorySlug(c)}`} className={`chip${cat === c ? ' is-active' : ''}`}>
              {c} <span className="count">{POSTS.filter((p) => p.category === c).length}</span>
            </Link>
          ))}
        </nav>
        <p className="count coll-count">{list.length} stories</p>
        {featured.length === 3 && (
          <div className="blog-featured">
            <BlogLook post={featured[0]} eyebrow={`${featured[0].category} · Start here`} cta="Read the guide" big />
            <BlogLook post={featured[1]} eyebrow={featured[1].category} />
            <BlogLook post={featured[2]} eyebrow={featured[2].category} />
          </div>
        )}
        <div className="grid">
          {rest.map((p, i) => <Card key={p.slug} post={p} eager={i < 4} />)}
        </div>
      </div>
    </section>
  );
}
