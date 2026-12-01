"""Turn the blog posts in content/blog/*.md into lib/blog.json for the /blog pages.

Run after adding or editing a post:  pip install markdown pyyaml && python3 scripts/build_blog.py

Each post is Markdown with YAML front matter (slug, title, meta_title, meta_description, keyword, secondary,
category, excerpt, images, image_alts, related). In the body:
  {{image1}} and {{image2}}  in-body photos (uploaded to R2 as blog/<slug>-image1.jpg etc.)
  ## Shop the Look           list of product and collection links, shown as product cards
  ## FAQ                     ### questions with answers, shown as an accordion with FAQPage data
  ## Related Reads           links to /blog/<slug>, shown as cards
Product links to https://blazedkitty.com/product/... become /product/... so they stay on the site.
"""
import glob, json, os, re
import markdown, yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = 'https://img.blazedkitty.com'
LINK = re.compile(r'\[([^\]]+)\]\(([^)]+)\)')
ORDER = ['what-is-y2k-fashion', 'what-is-y2k', 'what-is-y2k-aesthetic', 'what-is-a-y2k-outfit', 'y2k-fashion-men', 'what-are-y2k-jeans',
         'what-is-a-y2k-top', 'what-is-a-y2k-hoodie', 'what-is-a-y2k-dress', 'what-is-y2k-streetwear', 'what-is-y2k-grunge', 'what-is-cyber-y2k',
         'y2k-vs-indie', 'what-is-vintage-y2k', 'what-is-y2k-revival', 'y2k-clothing-brands', 'what-is-a-y2k-party', 'what-is-a-y2k-bag',
         'what-is-y2k-jewelry', 'what-is-y2k-makeup', 'what-are-y2k-nails', 'y2k-hairstyles', 'what-is-y2k-music', 'what-is-the-y2k-movie-about',
         'y2k-dress-to-impress', 'what-is-the-y2k-bug']


def local(url: str) -> str:
    """Site links stay on the site."""
    return re.sub(r'^https?://(www\.)?blazedkitty\.com', '', url) or '/'


def photo(slug: str, key: str) -> str:
    return f'{IMG}/blog/{slug}-{key}.jpg'


def figure(slug: str, key: str, alt: str) -> str:
    base = f'{IMG}/w/blog/{slug}-{key}'
    srcset = ', '.join(f'{base}-{w}.webp {w}w' for w in (480, 828, 1200))
    alt = alt.replace('"', '&quot;')
    return (f'<figure><img src="{base}-828.webp" srcset="{srcset}" sizes="(max-width: 860px) 100vw, 820px" '
            f'alt="{alt}" width="1344" height="896" loading="lazy" decoding="async"></figure>')


def build(fp: str) -> dict:
    raw = open(fp, encoding='utf-8').read()
    m = re.match(r'---\n(.*?)\n---\n(.*)', raw, re.S)
    fm, body = yaml.safe_load(m.group(1)), m.group(2)
    slug, alts = fm['slug'], fm.get('image_alts') or {}
    parts = re.split(r'(?m)^## ', body)
    main, shop, collections, faq, related = [parts[0]], [], [], [], []
    for part in parts[1:]:
        title, _, rest = part.partition('\n')
        t = title.strip().lower()
        if t.startswith('shop the look'):
            for name, url in (LINK.findall(l)[0] for l in rest.splitlines() if LINK.search(l)):
                if '/product/' in url:
                    shop.append(local(url).rsplit('/', 1)[-1])
                else:
                    collections.append({'label': name, 'href': local(url)})
        elif t.startswith('faq'):
            for q in re.split(r'(?m)^### ', rest)[1:]:
                qt, _, a = q.partition('\n')
                faq.append({'q': qt.strip(), 'a': re.sub(r'\s+', ' ', LINK.sub(r'\1', a)).strip(),
                            'html': markdown.markdown(a.strip())})
        elif t.startswith('related'):
            related += [LINK.findall(l)[0][1].rstrip('/').rsplit('/', 1)[-1] for l in rest.splitlines() if LINK.search(l)]
        else:
            main.append(f'## {title}\n{rest}')
    html = markdown.markdown('\n'.join(main))
    for key in ('image1', 'image2'):
        html = re.sub(r'<p>\s*\{\{%s\}\}\s*</p>|\{\{%s\}\}' % (key, key), figure(slug, key, alts.get(key, fm['title'])), html)
    on_site = lambda s: re.sub(r'href="https?://(?:www\.)?blazedkitty\.com([^"]*)"', lambda mm: f'href="{mm.group(1) or "/"}"', s)
    html = on_site(html)
    faq = [{**f, 'html': on_site(f['html'])} for f in faq]
    words = len(re.sub(r'<[^>]+>', ' ', html).split())
    return {
        'slug': slug, 'title': fm['title'], 'metaTitle': fm.get('meta_title') or fm['title'],
        'description': fm.get('meta_description', ''), 'keyword': fm.get('keyword', ''), 'category': fm.get('category', ''),
        'excerpt': fm.get('excerpt', ''), 'date': str(fm.get('date') or '2026-12-01'),
        'hero': photo(slug, 'hero'), 'heroAlt': alts.get('hero', fm['title']),
        'html': html, 'shop': shop, 'collections': collections, 'faq': faq, 'related': related,
        'minutes': max(3, round(words / 230)),
    }


posts = [build(fp) for fp in sorted(glob.glob(os.path.join(ROOT, 'content', 'blog', '*.md')))]
posts.sort(key=lambda p: ORDER.index(p['slug']) if p['slug'] in ORDER else len(ORDER))
slugs = {p['slug'] for p in posts}
for p in posts:
    missing = [s for s in p['related'] if s not in slugs]
    if missing:
        print(f"{p['slug']}: related post not found: {missing}")
with open(os.path.join(ROOT, 'lib', 'blog.json'), 'w', encoding='utf-8') as f:
    json.dump(posts, f, ensure_ascii=False, indent=1)
print(f'{len(posts)} posts -> lib/blog.json')
