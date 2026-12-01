import Link from 'next/link';
import { img, srcSet } from '@/lib/img';
import type { BlogPost } from '@/lib/blog';

/** Photo card for a blog post, in the same style as the home page "Get the look" tiles. */
export default function BlogLook({ post, eyebrow, cta, big }: { post: BlogPost; eyebrow: string; cta?: string; big?: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`} className={`look-hero blog-look${big ? ' is-big' : ''}`}>
      <div className="photo">
        <img src={img(post.hero, big ? 1080 : 768)} srcSet={srcSet(post.hero, [480, 768, 1080])} sizes={big ? '(max-width: 860px) 100vw, 50vw' : '(max-width: 860px) 100vw, 25vw'} alt={post.heroAlt} />
      </div>
      <div className="look-copy">
        <span className="eyebrow">{eyebrow}</span>
        <h2>{post.title}</h2>
        {cta && <span className="btn btn-white">{cta}</span>}
      </div>
    </Link>
  );
}
