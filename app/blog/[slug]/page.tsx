import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Crumbs from '@/components/Crumbs';
import ProductCard from '@/components/ProductCard';
import Newsletter from '@/components/Newsletter';
import BlogLook from '@/components/BlogLook';
import { getProduct } from '@/lib/products';
import { img, srcSet } from '@/lib/img';
import { POSTS, categorySlug, formatDate, getPost } from '@/lib/blog';
import { BRAND, SITE_URL, WELCOME_PERCENT } from '@/lib/site';

export const dynamicParams = false;
export const generateStaticParams = () => POSTS.map((p) => ({ slug: p.slug }));

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const post = getPost(params.slug);
  if (!post) return {};
  return {
    title: { absolute: post.metaTitle },
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: 'article', title: post.metaTitle, description: post.description, url: `/blog/${post.slug}`, images: [{ url: post.hero, width: 1344, height: 896, alt: post.heroAlt }], publishedTime: post.date },
    twitter: { card: 'summary_large_image', title: post.metaTitle, description: post.description, images: [post.hero] },
  };
}

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug);
  if (!post) notFound();
  const products = post.shop.map((s) => getProduct(s)).filter((p): p is NonNullable<typeof p> => !!p && !p.afterDark);
  const related = post.related.map(getPost).filter((p): p is NonNullable<typeof p> => !!p);
  const url = `${SITE_URL}/blog/${post.slug}`;
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.description, image: [post.hero],
      datePublished: post.date, dateModified: post.date, mainEntityOfPage: url, keywords: post.keyword,
      author: { '@type': 'Organization', name: BRAND, url: SITE_URL }, publisher: { '@type': 'Organization', name: BRAND, url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: url },
      ],
    },
    ...(post.faq.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: post.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
  ];

  return (
    <article className="blog-post">
      <div className="wrap">
        <div className="post-col">
          <Crumbs items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: post.category, href: `/blog?c=${categorySlug(post.category)}` }]} />
          <header className="post-head">
            <span className="tile-kicker">{post.category}</span>
            <h1>{post.title}</h1>
            <div className="post-meta"><span>By {BRAND}</span><span>{formatDate(post.date)}</span><span>{post.minutes} min read</span></div>
          </header>
          <div className="post-hero">
            <img src={img(post.hero, 1080)} srcSet={srcSet(post.hero, [480, 768, 1080, 1600])} sizes="(max-width: 860px) 100vw, 820px" alt={post.heroAlt} width={1344} height={896} />
          </div>
          <div className="post-body" dangerouslySetInnerHTML={{ __html: post.html }} />
        </div>

        {products.length > 0 && (
          <section className="post-sec">
            <div className="sec-head"><h2>Shop the look</h2>{post.collections[0] && <Link className="link" href={post.collections[0].href}>Shop all</Link>}</div>
            <div className="grid">{products.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
            {post.collections.length > 0 && (
              <div className="post-colls">{post.collections.map((c) => <Link key={c.href} className="btn" href={c.href}>{c.label}</Link>)}</div>
            )}
          </section>
        )}

        <div className="post-col">
          {post.faq.length > 0 && (
            <section className="post-sec">
              <h2 className="post-h2">FAQ</h2>
              <div className="faq">
                {post.faq.map((f, i) => (
                  <details key={f.q} className="acc" open={i === 0}>
                    <summary>{f.q}</summary>
                    <div className="post-faq-a" dangerouslySetInnerHTML={{ __html: f.html }} />
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        {related.length > 0 && (
          <section className="post-sec">
            <div className="sec-head"><h2>Related reads</h2><Link className="link" href="/blog">View all</Link></div>
            <div className="blog-related">{related.map((r) => <BlogLook key={r.slug} post={r} eyebrow={r.category} />)}</div>
          </section>
        )}

        <section className="post-sec">
          <div className="club">
            <div>
              <h2>Get {WELCOME_PERCENT}% off your first order</h2>
              <p className="lede">Join the Bad Kitty Club for new Y2K drops, restocks and members-only codes.</p>
            </div>
            <Newsletter />
          </div>
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </article>
  );
}
