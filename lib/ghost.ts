/**
 * Client Ghost Content API (lecture seule) + adaptateurs vers les modèles d'affichage.
 * Utilisé exclusivement côté serveur (Server Components d'app/).
 */
import type { CompilationItem, NewsItem, TickerItem, VideoItem } from '@/app/types';
import type { Locale } from './i18n/config';
import { getDictionary } from './i18n/dictionaries';

export const GHOST_URL = (process.env.GHOST_API_URL ?? 'https://cms.cmfidouala.com').replace(/\/+$/, '');
const CONTENT_KEY = process.env.GHOST_CONTENT_API_KEY ?? '';
export const isGhostConfigured = Boolean(CONTENT_KEY);

// --- Types Ghost (sous-ensemble utile) ---

export interface GhostCount {
    posts: number;
}

export interface GhostTag {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    feature_image: string | null;
    visibility: 'public' | 'internal';
    count?: GhostCount;
}

export interface GhostAuthor {
    id: string;
    name: string;
    slug: string;
    profile_image: string | null;
}

export interface GhostPost {
    id: string;
    uuid: string;
    title: string;
    slug: string;
    html: string | null;
    excerpt: string | null;
    custom_excerpt: string | null;
    feature_image: string | null;
    featured: boolean;
    page: boolean;
    status: string;
    published_at: string | null;
    updated_at: string | null;
    reading_time: number;
    url: string;
    primary_tag?: GhostTag;
    primary_author?: GhostAuthor;
    tags?: GhostTag[];
    authors?: GhostAuthor[];
    meta_title: string | null;
    meta_description: string | null;
}

export interface GhostSettings {
    title: string;
    description: string;
    logo: string | null;
    icon: string | null;
    cover_image: string | null;
    navigation: string;
    lang: string;
}

export interface GhostPagination {
    page: number;
    limit: number;
    pages: number;
    total: number;
    next: number | null;
    prev: number | null;
}

interface ListResponse {
    posts?: GhostPost[];
    pages?: GhostPost[];
    tags?: GhostTag[];
    authors?: GhostAuthorFull[];
    settings?: GhostSettings;
    meta?: { pagination?: GhostPagination };
}

// --- Requêtes ---

type Params = Record<string, string | number | boolean | undefined>;

async function request(
    resource: 'posts' | 'pages' | 'tags' | 'authors' | 'settings',
    params: Params = {},
): Promise<ListResponse> {
    if (!isGhostConfigured) throw new Error('GHOST_CONTENT_API_KEY manquante (.env.local)');
    const search = new URLSearchParams({ key: CONTENT_KEY });
    for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
    }
    const res = await fetch(`${GHOST_URL}/ghost/api/content/${resource}/?${search.toString()}`, {
        next: { revalidate: 60, tags: ['ghost'] },
    });
    if (!res.ok) throw new Error(`Ghost ${resource}: HTTP ${res.status}`);
    return res.json();
}

export async function getSettings(): Promise<GhostSettings | null> {
    try {
        const data = await request('settings');
        return data.settings ?? null;
    } catch {
        return null;
    }
}

export async function getPosts(opts: { limit?: number; page?: number; filter?: string; include?: string; order?: string; fields?: string } = {}): Promise<{ posts: GhostPost[]; pagination?: GhostPagination }> {
    const data = await request('posts', {
        limit: opts.limit ?? 9,
        page: opts.page,
        filter: opts.filter,
        include: opts.include ?? 'tags,authors',
        order: opts.order ?? 'published_at desc',
        fields: opts.fields,
    });
    return { posts: data.posts ?? [], pagination: data.meta?.pagination };
}

export async function getFeaturedPost(): Promise<GhostPost | null> {
    const { posts } = await getPosts({ limit: 1, filter: 'featured:true' });
    if (posts[0]) return posts[0];
    const latest = await getPosts({ limit: 1 });
    return latest.posts[0] ?? null;
}

export async function getPostBySlug(slug: string): Promise<GhostPost | null> {
    try {
        const data = await request('posts', {
            filter: `slug:'${slug.replace(/'/g, "\\'")}'`,
            limit: 1,
            include: 'tags,authors',
        });
        return data.posts?.[0] ?? null;
    } catch {
        return null;
    }
}

function publicTagSlugs(post: GhostPost): string[] {
    return (post.tags ?? [])
        .filter((tg) => tg.visibility === 'public')
        .map((tg) => tg.slug)
        .slice(0, 6);
}

function topicFilter(tagSlugs: string[]): string {
    const quoted = tagSlugs.map((s) => `'${s}'`);
    return quoted.length === 1 ? `tag:${quoted[0]}` : `tag:[${quoted.join(',')}]`;
}

/** Articles partageant au moins un tag public avec le post (hors lui-même). */
async function fetchTopicCandidates(post: GhostPost, limit: number): Promise<GhostPost[]> {
    const tagSlugs = publicTagSlugs(post);
    if (tagSlugs.length === 0) return [];
    const { posts } = await getPosts({ limit: limit + 1, filter: topicFilter(tagSlugs) });
    return posts.filter((p) => p.slug !== post.slug).slice(0, limit);
}

function sharedTagCount(candidate: GhostPost, ownerTags: Set<string>): number {
    return publicTagSlugs(candidate).filter((s) => ownerTags.has(s)).length;
}

/**
 * Articles liés : même union de tags publics (pool élargi), classés par nombre de tags partagés,
 * puis même rubrique principale, puis date ; complétés par les plus récents si besoin.
 */
export async function getRelatedPosts(post: GhostPost, limit = 3): Promise<GhostPost[]> {
    const primary = post.primary_tag?.slug;
    const ownerTags = new Set(publicTagSlugs(post));
    try {
        let candidates = await fetchTopicCandidates(post, 30);
        if (candidates.length < limit) {
            const { posts } = await getPosts({ limit: limit + 6 });
            const seen = new Set([...candidates.map((p) => p.slug), post.slug]);
            candidates = candidates.concat(posts.filter((p) => !seen.has(p.slug)));
        }
        const primaryMatch = (c: GhostPost) => (primary && c.primary_tag?.slug === primary ? 1 : 0);
        candidates.sort((a, b) => {
            const shared = sharedTagCount(b, ownerTags) - sharedTagCount(a, ownerTags);
            if (shared !== 0) return shared;
            const sameSection = primaryMatch(b) - primaryMatch(a);
            if (sameSection !== 0) return sameSection;
            return (b.published_at ?? '').localeCompare(a.published_at ?? '');
        });
        return candidates.slice(0, limit);
    } catch {
        return [];
    }
}

/** Articles du même sujet : même union de tags publics, sans repli sur les récents ni tri. */
export async function getSameTopicPosts(post: GhostPost, limit = 4): Promise<GhostPost[]> {
    try {
        return await fetchTopicCandidates(post, limit);
    } catch {
        return [];
    }
}

/** Articles adjacents : plus ancien (prev) et plus récent (next) par date de publication (id en départage). */
export async function getAdjacentPosts(
    post: GhostPost,
): Promise<{ prev: GhostPost | null; next: GhostPost | null }> {
    if (!post.published_at) return { prev: null, next: null };
    const at = post.published_at;
    try {
        const [older, newer] = await Promise.all([
            getPosts({
                limit: 1,
                filter: `published_at:<'${at}',published_at:'${at}'+id:<'${post.id}'`,
                order: 'published_at desc, id desc',
            }),
            getPosts({
                limit: 1,
                filter: `published_at:>'${at}',published_at:'${at}'+id:>'${post.id}'`,
                order: 'published_at asc, id asc',
            }),
        ]);
        return { prev: older.posts[0] ?? null, next: newer.posts[0] ?? null };
    } catch {
        return { prev: null, next: null };
    }
}

export interface GhostAuthorFull extends GhostAuthor {
    bio?: string | null;
    count?: GhostCount;
}

/** Auteur par slug (avec nombre d'articles). */
export async function getAuthorBySlug(slug: string): Promise<GhostAuthorFull | null> {
    try {
        const data = await request('authors', {
            filter: `slug:'${slug.replace(/'/g, "\\'")}'`,
            include: 'count.posts',
            limit: 1,
        });
        return data.authors?.[0] ?? null;
    } catch {
        return null;
    }
}

export async function getLatestPostByTag(tagSlug: string): Promise<GhostPost | null> {
    try {
        const { posts } = await getPosts({ limit: 1, filter: `tag:'${tagSlug}'` });
        return posts[0] ?? null;
    } catch {
        return null;
    }
}

export async function getTagBySlug(slug: string): Promise<GhostTag | null> {
    try {
        const data = await request('tags', { filter: `slug:'${slug.replace(/'/g, "\\'")}'`, include: 'count.posts', limit: 1 });
        return data.tags?.[0] ?? null;
    } catch {
        return null;
    }
}

export async function getTags(limit = 50): Promise<GhostTag[]> {
    try {
        const data = await request('tags', { limit, include: 'count.posts', filter: 'visibility:public' });
        return data.tags ?? [];
    } catch {
        return [];
    }
}

/** Pages Ghost (liste légère pour le sitemap). */
export async function getPages(): Promise<GhostPost[]> {
    try {
        const data = await request('pages', { limit: 100, fields: 'slug,updated_at,published_at' });
        return data.pages ?? [];
    } catch {
        return [];
    }
}

/** Auteurs avec nombre d'articles (sitemap). */
export async function getAuthors(): Promise<GhostAuthorFull[]> {
    try {
        const data = await request('authors', { limit: 50, include: 'count.posts' });
        return data.authors ?? [];
    } catch {
        return [];
    }
}

export async function getPageBySlug(slug: string): Promise<GhostPost | null> {
    try {
        const data = await request('pages', { filter: `slug:'${slug.replace(/'/g, "\\'")}'`, limit: 1, include: 'tags,authors' });
        return data.pages?.[0] ?? null;
    } catch {
        return null;
    }
}

// --- Utilitaires ---

export function absoluteImage(url: string | null | undefined): string {
    if (!url) return '';
    return url.startsWith('/') ? GHOST_URL + url : url;
}

/** Version optimisée (largeur 1200) d'une image Ghost pour les aperçus de liens (og:image léger). */
export function ogImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.includes('/content/images/') && !url.includes('/content/images/size/')) {
        return url.replace('/content/images/', '/content/images/size/w1200/');
    }
    return url;
}

/** Réécrit les URL relatives d'images dans le HTML Ghost vers leur URL absolue. */
export function absolutizeHtml(html: string | null | undefined): string {
    if (!html) return '';
    const withImages = html.replace(
        /((?:src|href)=")(\/(?:content\/images|images)\/[^"]*)(")/g,
        (_m, pre: string, path: string, post: string) => `${pre}${GHOST_URL}${path}${post}`,
    );
    // Ghost enregistre les liens internes avec l'URL absolue du CMS (ex. https://cms…/page/x) :
    // on les ramène en chemin relatif pour qu'ils pointent sur le site public (la langue
    // est ajoutée par la redirection i18n).
    const escapedHost = GHOST_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return withImages.replace(
        new RegExp(`(href=")${escapedHost}/(?!content/)([^"]*)(")`, 'g'),
        (_m, pre: string, rest: string, post: string) => `${pre}/${rest}${post}`,
    );
}

/** Visuel de marque utilisé quand un article/tag n'a pas d'image dans Ghost. */
const FALLBACK_IMAGE = (_seed: string) => '/placeholder.svg';

export function stripHtml(value: string | null | undefined): string {
    return (value ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function formatDate(iso: string | null | undefined, locale: Locale = 'fr'): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const intlLocale = locale === 'en' ? 'en-GB' : 'fr-FR';
    const date = d.toLocaleDateString(intlLocale, {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Douala',
    });
    const time = d
        .toLocaleTimeString(intlLocale, { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala' })
        .replace(':', locale === 'fr' ? 'h' : ':');
    return `${date.charAt(0).toUpperCase()}${date.slice(1)}, ${time}`;
}

export function formatTime(iso: string | null | undefined, locale: Locale = 'fr'): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d
        .toLocaleTimeString(locale === 'en' ? 'en-GB' : 'fr-FR', {
            hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Douala',
        })
        .replace(':', locale === 'fr' ? 'h' : ':');
}

/** « il y a 2 h » / « 2h ago » pour les cartes ; date courte au-delà de 7 jours. */
export function formatRelative(iso: string | null | undefined, locale: Locale = 'fr'): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
    const abs = Math.abs(diffSec);
    const rtf = new Intl.RelativeTimeFormat(locale === 'en' ? 'en-GB' : 'fr-FR', { numeric: 'auto' });
    if (abs < 60) return locale === 'en' ? 'just now' : "à l'instant";
    if (abs < 3600) return rtf.format(-Math.round(diffSec / 60), 'minute');
    if (abs < 86400) return rtf.format(-Math.round(diffSec / 3600), 'hour');
    if (abs < 7 * 86400) return rtf.format(-Math.round(diffSec / 86400), 'day');
    return d.toLocaleDateString(locale === 'en' ? 'en-GB' : 'fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Africa/Douala',
    });
}

// --- Adaptateurs vers les modèles d'interface (localisés) ---

export function postToNewsItem(p: GhostPost, locale: Locale = 'fr'): NewsItem {
    const dict = getDictionary(locale);
    return {
        id: p.id,
        title: p.title,
        image: absoluteImage(p.feature_image) || FALLBACK_IMAGE(p.slug),
        tag: p.primary_tag?.name ?? (locale === 'en' ? 'News' : 'Actualité'),
        tagColor: p.primary_tag?.slug === 'temoignages' ? 'orange' : 'blue',
        date: formatRelative(p.published_at, locale),
        author: p.primary_author ? `${dict.common.by} ${p.primary_author.name}` : undefined,
        href: `/${locale}/article/${p.slug}`,
    };
}

export function postToVideoItem(p: GhostPost, locale: Locale = 'fr'): VideoItem {
    const dict = getDictionary(locale);
    return {
        id: p.id,
        title: p.title,
        image: absoluteImage(p.feature_image) || FALLBACK_IMAGE(`video-${p.slug}`),
        tag: p.primary_tag?.name ?? dict.common.videoTag,
        href: `/${locale}/article/${p.slug}`,
    };
}

export function postToTickerItem(p: GhostPost, locale: Locale = 'fr'): TickerItem {
    return {
        time: formatTime(p.published_at, locale),
        text: p.title,
        href: `/${locale}/article/${p.slug}`,
    };
}

export function tagToCompilationItem(t: GhostTag, latestPostImage?: string | null, locale: Locale = 'fr'): CompilationItem {
    return {
        id: t.id,
        title: t.name,
        // Visuel : image du post le plus récent de la compilation, sinon image du tag, sinon marque
        image: absoluteImage(latestPostImage) || absoluteImage(t.feature_image) || FALLBACK_IMAGE(`tag-${t.slug}`),
        tag: 'Compilation',
        articleCount: t.count?.posts ?? 0,
        href: `/${locale}/rubrique/${t.slug}`,
    };
}
