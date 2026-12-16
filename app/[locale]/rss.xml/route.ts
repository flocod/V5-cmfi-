import { getPosts } from '@/lib/ghost';
import { localizeListsMeta } from '@/lib/localize';
import { escapeXml, SITE_NAME, SITE_URL } from '@/lib/seo';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { isLocale, LOCALES, type Locale } from '@/lib/i18n/config';

export const revalidate = 600;

export function generateStaticParams() {
    return LOCALES.map((locale) => ({ locale }));
}

interface RouteContext {
    params: Promise<{ locale: string }>;
}

export async function GET(_req: Request, ctx: RouteContext): Promise<Response> {
    const { locale: rawLocale } = await ctx.params;
    if (!isLocale(rawLocale)) return new Response('Not found', { status: 404 });
    const locale: Locale = rawLocale;
    const dict = getDictionary(locale);

    let posts: Awaited<ReturnType<typeof getPosts>>['posts'] = [];
    try {
        const res = await getPosts({
            limit: 30,
            fields: 'slug,title,excerpt,custom_excerpt,published_at',
            include: 'tags',
        });
        posts = res.posts;
    } catch {
        posts = [];
    }
    if (locale === 'en' && posts.length > 0) {
        [posts] = await localizeListsMeta([posts], locale);
    }

    const items = posts
        .map((post) => {
            const link = `${SITE_URL}/${locale}/article/${post.slug}`;
            const description = (post.custom_excerpt || post.excerpt || '')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            const category = post.primary_tag?.name;
            return [
                '    <item>',
                `      <title>${escapeXml(post.title)}</title>`,
                `      <link>${escapeXml(link)}</link>`,
                `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
                post.published_at ? `      <pubDate>${new Date(post.published_at).toUTCString()}</pubDate>` : '',
                description ? `      <description>${escapeXml(description)}</description>` : '',
                category ? `      <category>${escapeXml(category)}</category>` : '',
                '    </item>',
            ]
                .filter(Boolean)
                .join('\n');
        })
        .join('\n');

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '  <channel>',
        `    <title>${escapeXml(SITE_NAME)}</title>`,
        `    <link>${escapeXml(`${SITE_URL}/${locale}`)}</link>`,
        `    <description>${escapeXml(dict.meta.description)}</description>`,
        `    <language>${locale === 'en' ? 'en' : 'fr'}</language>`,
        `    <atom:link href="${escapeXml(`${SITE_URL}/${locale}/rss.xml`)}" rel="self" type="application/rss+xml" />`,
        `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
        items,
        '  </channel>',
        '</rss>',
        '',
    ].join('\n');

    return new Response(xml, {
        headers: {
            'Content-Type': 'application/rss+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=600',
        },
    });
}
