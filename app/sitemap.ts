import type { MetadataRoute } from 'next';
import { getAuthors, getPages, getPosts, getTags } from '@/lib/ghost';
import { SITE_URL } from '@/lib/seo';
import { LOCALES } from '@/lib/i18n/config';

// La fraîcheur réelle suit le cache Ghost (revalidate 60 s).
export const revalidate = 3600;

interface LogicalEntry {
    /** Chemin sans locale : '' pour l'accueil, '/article/slug', … */
    path: string;
    lastModified?: Date;
}

function toDate(value: string | null | undefined): Date | undefined {
    if (!value) return undefined;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d;
}

async function postEntries(): Promise<LogicalEntry[]> {
    const entries: LogicalEntry[] = [];
    try {
        let page = 1;
        let pages = 1;
        do {
            const res = await getPosts({
                limit: 100,
                page,
                fields: 'slug,updated_at,published_at',
                include: '',
            });
            for (const p of res.posts) {
                entries.push({
                    path: `/article/${p.slug}`,
                    lastModified: toDate(p.updated_at ?? p.published_at),
                });
            }
            pages = res.pagination?.pages ?? 1;
            page += 1;
        } while (page <= pages);
    } catch {
        /* sitemap partiel si Ghost est indisponible */
    }
    return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [posts, tags, authors, pages] = await Promise.all([
        postEntries(),
        getTags(200),
        getAuthors(),
        getPages(),
    ]);

    const logical: LogicalEntry[] = [
        { path: '' },
        { path: '/en-direct' },
        ...posts,
        ...tags
            .filter((t) => (t.count?.posts ?? 0) > 0)
            .map((t) => ({ path: `/rubrique/${t.slug}` })),
        ...authors
            .filter((a) => (a.count?.posts ?? 0) > 0)
            .map((a) => ({ path: `/auteur/${a.slug}` })),
        ...pages.map((p) => ({ path: `/page/${p.slug}`, lastModified: toDate(p.updated_at ?? p.published_at) })),
    ];

    const out: MetadataRoute.Sitemap = [];
    for (const entry of logical) {
        const fr = `${SITE_URL}/fr${entry.path}`;
        const en = `${SITE_URL}/en${entry.path}`;
        for (const locale of LOCALES) {
            out.push({
                url: `${SITE_URL}/${locale}${entry.path}`,
                lastModified: entry.lastModified,
                alternates: {
                    languages: { fr, en, 'x-default': fr },
                },
            });
        }
    }
    return out;
}
