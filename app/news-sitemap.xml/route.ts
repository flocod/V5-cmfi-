import { getPosts } from '@/lib/ghost';
import { escapeXml, SITE_NAME, SITE_URL } from '@/lib/seo';
import { translateMany } from '@/lib/translate';
import { LOCALES } from '@/lib/i18n/config';

export const revalidate = 600;

/** Fenêtre Google News : articles publiés dans les 48 dernières heures. */
const WINDOW_MS = 48 * 60 * 60 * 1000;

export async function GET(): Promise<Response> {
    let posts: Awaited<ReturnType<typeof getPosts>>['posts'] = [];
    try {
        const res = await getPosts({ limit: 100, fields: 'slug,title,published_at', include: '' });
        const cutoff = Date.now() - WINDOW_MS;
        posts = res.posts.filter((p) => p.published_at && new Date(p.published_at).getTime() >= cutoff);
    } catch {
        posts = [];
    }

    const enTitles = posts.length ? await translateMany(posts.map((p) => p.title), 'en', 'text') : [];

    const urls: string[] = [];
    posts.forEach((post, i) => {
        for (const locale of LOCALES) {
            const title = locale === 'en' ? enTitles[i] || post.title : post.title;
            urls.push(
                [
                    '  <url>',
                    `    <loc>${escapeXml(`${SITE_URL}/${locale}/article/${post.slug}`)}</loc>`,
                    '    <news:news>',
                    '      <news:publication>',
                    `        <news:name>${escapeXml(SITE_NAME)}</news:name>`,
                    `        <news:language>${locale}</news:language>`,
                    '      </news:publication>',
                    `      <news:publication_date>${escapeXml(post.published_at ?? '')}</news:publication_date>`,
                    `      <news:title>${escapeXml(title)}</news:title>`,
                    '    </news:news>',
                    '  </url>',
                ].join('\n'),
            );
        }
    });

    const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
        (urls.length ? `${urls.join('\n')}\n` : '') +
        '</urlset>\n';

    return new Response(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=600',
        },
    });
}
