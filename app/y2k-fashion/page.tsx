import type { Metadata } from 'next';
import Link from 'next/link';
import Crumbs from '@/components/Crumbs';
import ProductCard from '@/components/ProductCard';
import { collectionHref, getCollection, productsIn } from '@/lib/catalog';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Y2K Fashion Guide: Key Pieces, Styles and Outfit Ideas',
  description: 'What Y2K fashion is, the pieces every Y2K closet needs, the styles inside it (grunge, goth, emo, coquette, harajuku) and easy outfit formulas.',
  alternates: { canonical: '/y2k-fashion' },
};

/** A few pieces from a collection, for the guide. */
function picks(slug: string, n = 4) {
  const c = getCollection(slug);
  return c ? productsIn(c).slice(0, n) : [];
}

const L = ({ slug, children }: { slug: string; children: React.ReactNode }) => (
  <Link className="link" href={collectionHref(slug)}>{children}</Link>
);

const KEY_PIECES = [
  { slug: 'y2k-baby-tees', title: 'Baby tees', text: 'Small, tight and cropped right above the belly button. Plain, glittery, graphic or with a slogan, they go with everything on this list.' },
  { slug: 'y2k-baggy-jeans', title: 'Baggy and low-rise jeans', text: 'Wide legs that pool over your shoes, or a low waist that sits on your hips. Look for light washes, acid wash, stitching on the pockets and rhinestones.' },
  { slug: 'y2k-zip-up-hoodies', title: 'Zip-up hoodies', text: 'Cropped and fitted, or big and boxy with rhinestones and graphics across the back. Wear one open over a cami or zipped up to the chin.' },
  { slug: 'y2k-mini-skirts', title: 'Mini skirts', text: 'Pleated, denim, lace or plaid. Add leg warmers, knee socks or tights when it gets cold.' },
  { slug: 'y2k-platform-shoes', title: 'Platform shoes', text: 'Chunky soles add a few inches and make even a plain tee and jeans look like an outfit.' },
  { slug: 'y2k-jewelry', title: 'Chunky jewelry', text: 'Stacked rings, chokers, chains and charms. In Y2K, more is more.' },
];

const STYLES = [
  ['y2k-grunge', 'Grunge', 'Ripped denim, flannel, band tees and messy layers.'],
  ['y2k-goth', 'Goth', 'All black, with lace, corsets, crosses and silver.'],
  ['y2k-emo', 'Emo', 'Stripes, skinny jeans, studded belts and dark eyeliner energy.'],
  ['y2k-punk', 'Punk', 'Plaid, chains, safety pins and spikes.'],
  ['y2k-coquette', 'Coquette', 'Bows, lace, pink and baby-doll shapes.'],
  ['y2k-fairy-grunge', 'Fairy grunge', 'Soft and dreamy, but worn in: mesh, lace and faded colors.'],
  ['y2k-harajuku', 'Harajuku', 'Bold colors, cute prints and anime touches, all at once.'],
  ['y2k-streetwear', 'Streetwear', 'Baggy fits, jerseys, cargo pants and caps.'],
];

const DETAILS = [
  ['y2k-rhinestone', 'Rhinestones'], ['y2k-stars', 'Stars'], ['y2k-leopard-print', 'Leopard print'],
  ['y2k-acid-wash', 'Acid wash'], ['y2k-lace', 'Lace'], ['y2k-skulls', 'Skulls'], ['y2k-stripes', 'Stripes'],
];

const OUTFITS = [
  ['The classic', 'Baby tee + low-rise baggy jeans + platform sneakers + a stack of rings.'],
  ['Night out', 'Corset top + mini skirt + knee-high boots + a choker.'],
  ['Soft goth', 'Black lace cami + cardigan + pleated skirt + Mary Janes.'],
  ['Lazy day', 'Oversized zip hoodie + sweatpants + a beanie.'],
  ['Skater', 'Graphic tee + jorts + long socks + chunky sneakers.'],
];

const FAQS = [
  ['What does Y2K mean?', 'Y2K stands for “year 2000.” Y2K fashion is the style of the late 1990s and early 2000s: low-rise jeans, baby tees, tracksuits, rhinestones, platform shoes and lots of shine.'],
  ['How do I start a Y2K wardrobe?', 'Start with three pieces that mix with everything: a baby tee, a pair of baggy or low-rise jeans, and a zip-up hoodie. Then add one statement piece, like platform shoes or a rhinestone top.'],
  ['Do Y2K tops run small?', 'Often, yes. Baby tees and crop tops are cut short and fitted on purpose. Check the size guide on each product page, and size up if you want a looser fit.'],
  ['Is Y2K only for women?', 'No. Baggy jeans, graphic tees, jerseys, zip hoodies and chains are all part of men’s Y2K style too. See Y2K for men in the menu.'],
];

export default function Y2kFashionPage() {
  const trending = picks('y2k-trending', 8);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };

  return (
    <section className="sec info-page">
      <div className="wrap">
        <Crumbs items={[{ label: 'Home', href: '/' }]} />
        <div className="shop-head"><h1>Y2K Fashion Guide</h1></div>
        <p className="lede">Everything you need to dress like it’s 2003: the key pieces, the styles inside Y2K, and outfits you can copy.</p>

        <div className="info-body">
          <h2>What is Y2K fashion?</h2>
          <p>
            Y2K is short for “year 2000.” The style mixes everything people wore in the late ’90s and early 2000s: tiny tops, low waists,
            baggy denim, glitter, butterflies, rhinestones and platform shoes. It’s loud, fun and a little messy, and it pairs easily with
            darker looks like grunge and goth.
          </p>

          <h2>The key pieces</h2>
          {KEY_PIECES.map((k) => (
            <div key={k.slug}>
              <h3><L slug={k.slug}>{k.title}</L></h3>
              <p>{k.text}</p>
            </div>
          ))}

          <h2>Styles inside Y2K</h2>
          <p>Y2K isn’t one look. Pick the one that feels like you, or mix two.</p>
          <ul>
            {STYLES.map(([slug, name, text]) => (
              <li key={slug}><L slug={slug}><b>{name}</b></L>: {text}</li>
            ))}
          </ul>

          <h2>Prints and details to look for</h2>
          <div className="guide-links">
            {DETAILS.map(([slug, name]) => <Link key={slug} href={collectionHref(slug)}>{name}</Link>)}
          </div>

          <h2>Five easy Y2K outfits</h2>
          <ul>
            {OUTFITS.map(([name, recipe]) => <li key={name}><b>{name}:</b> {recipe}</li>)}
          </ul>

          <h2>Fit and sizing tips</h2>
          <ul>
            <li>Baby tees and crop tops are cut small on purpose. Size up for a relaxed fit.</li>
            <li>For baggy jeans, go by your waist. The legs are meant to be loose.</li>
            <li>Low-rise jeans sit about 2 to 3 inches below your belly button.</li>
            <li>Every product page has its own size guide. Check it before you order.</li>
          </ul>

          <h2>Questions</h2>
          {FAQS.map(([q, a]) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}

          <p>
            Ready to shop? Browse <L slug="all">all Y2K clothing</L>, see what’s <L slug="y2k-new-in">new in</L>, or start
            under $20 with our <L slug="y2k-under-20">Y2K Under $20</L> picks.
          </p>
        </div>

        {trending.length > 0 && (
          <>
            <div className="shop-head" style={{ marginTop: 40 }}><h2 style={{ fontSize: 28 }}>Trending Y2K pieces</h2></div>
            <div className="grid">
              {trending.map((p) => <ProductCard key={p.slug} product={p} />)}
            </div>
            <p style={{ marginTop: 16 }}><L slug="y2k-trending">See everything trending</L></p>
          </>
        )}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ ...jsonLd, url: `${SITE_URL}/y2k-fashion` }) }} />
    </section>
  );
}
