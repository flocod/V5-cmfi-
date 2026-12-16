/**
 * Recherche interne : corpus des articles Ghost gardé en mémoire (TTL 5 min),
 * texte normalisé (sans accents, minuscules), correspondance par mots (AND) pondérée.
 */
import { getPosts, stripHtml, type GhostPost } from './ghost';
import { translateText } from './translate';
import type { Locale } from './i18n/config';

interface CorpusPost {
    post: GhostPost;
    title: string;
    tags: string;
    excerpt: string;
    body: string;
}

interface Corpus {
    fetchedAt: number;
    posts: CorpusPost[];
}

const TTL_MS = 5 * 60 * 1000;
let corpus: Corpus | null = null;
let loading: Promise<Corpus> | null = null;

const STOPWORDS = new Set([
    'de', 'du', 'des', 'le', 'la', 'les', 'un', 'une', 'et', 'en', 'au', 'aux', 'ce', 'ces', 'cette',
    'pour', 'par', 'sur', 'dans', 'avec', 'sans', 'que', 'qui', 'quoi', 'est', 'sont', 'ne', 'pas',
    'plus', 'ou', 'se', 'sa', 'son', 'ses', 'il', 'elle', 'ils', 'elles', 'nous', 'vous', 'je', 'tu',
    'on', 'the', 'of', 'to', 'in', 'on', 'for', 'and', 'or', 'an', 'is', 'are', 'was', 'were', 'be',
    'with', 'from', 'by', 'at', 'as', 'it', 'its', 'this', 'that', 'these', 'those', 'their', 'his',
    'her', 'our', 'your',
]);

function normalize(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase();
}

function buildCorpusPost(post: GhostPost): CorpusPost {
    const tags = (post.tags ?? [])
        .filter((t) => t.visibility === 'public')
        .map((t) => `${t.name} ${t.slug}`)
        .join(' ');
    const excerpt = `${post.custom_excerpt ?? ''} ${post.excerpt ?? ''} ${post.meta_description ?? ''}`;
    return {
        post,
        title: normalize(post.title ?? ''),
        tags: normalize(tags),
        excerpt: normalize(excerpt),
        body: normalize(stripHtml(post.html)),
    };
}

async function fetchCorpus(): Promise<Corpus> {
    const all: GhostPost[] = [];
    let page = 1;
    let pages = 1;
    do {
        const res = await getPosts({ limit: 100, page });
        all.push(...res.posts);
        pages = res.pagination?.pages ?? 1;
        page += 1;
    } while (page <= pages);
    return { fetchedAt: Date.now(), posts: all.map(buildCorpusPost) };
}

async function getCorpus(): Promise<Corpus> {
    if (corpus && Date.now() - corpus.fetchedAt < TTL_MS) return corpus;
    if (!loading) {
        loading = fetchCorpus()
            .then((fresh) => {
                corpus = fresh;
                return fresh;
            })
            .finally(() => {
                loading = null;
            });
    }
    try {
        return await loading;
    } catch (e) {
        if (corpus) return corpus; // garde le corpus périmé plutôt qu'une erreur
        throw e;
    }
}

export function searchTokens(q: string): string[] {
    const words = normalize(q)
        .replace(/[^a-z0-9\s-]/g, ' ')
        .replace(/-/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2);
    const meaningful = words.filter((w) => !STOPWORDS.has(w));
    const tokens = (meaningful.length > 0 ? meaningful : words).slice(0, 8);
    return Array.from(new Set(tokens));
}

function countOccurrences(haystack: string, needle: string): number {
    if (!haystack || !needle) return 0;
    let count = 0;
    let from = 0;
    while (count < 3) {
        const found = haystack.indexOf(needle, from);
        if (found === -1) break;
        count += 1;
        from = found + needle.length;
    }
    return count;
}

export interface SearchResult {
    posts: GhostPost[];
    total: number;
}

export async function searchPosts(
    q: string,
    opts: { locale?: Locale; limit?: number } = {},
): Promise<SearchResult> {
    const locale = opts.locale ?? 'fr';
    const limit = opts.limit ?? 24;
    const rawQuery = q.trim().slice(0, 100);
    if (!rawQuery) return { posts: [], total: 0 };

    const data = await getCorpus();

    // Requête en anglais : on cherche à la fois le texte brut (articles rédigés en anglais) et sa
    // traduction en→fr (contenu source rédigé en français). On garde le meilleur score par article.
    const queries: string[] = [rawQuery];
    if (locale === 'en') {
        const translated = await translateText(rawQuery, 'fr', 'text', 'en');
        const t = (translated ?? '').trim();
        if (t && t.toLowerCase() !== rawQuery.toLowerCase()) queries.push(t);
    }

    const best = new Map<string, { item: CorpusPost; score: number }>();
    for (const queryText of queries) {
        const tokens = searchTokens(queryText);
        if (tokens.length === 0) continue;
        for (const item of data.posts) {
            let score = 0;
            let allMatched = true;
            for (const token of tokens) {
                const tokenScore =
                    countOccurrences(item.title, token) * 6 +
                    countOccurrences(item.tags, token) * 4 +
                    countOccurrences(item.excerpt, token) * 2 +
                    countOccurrences(item.body, token) * 1;
                if (tokenScore === 0) {
                    allMatched = false;
                    break;
                }
                score += tokenScore;
            }
            if (!allMatched || score <= 0) continue;
            const prev = best.get(item.post.id);
            if (!prev || score > prev.score) best.set(item.post.id, { item, score });
        }
    }

    const scored = Array.from(best.values());
    scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (b.item.post.published_at ?? '').localeCompare(a.item.post.published_at ?? '');
    });
    return { posts: scored.slice(0, limit).map((s) => s.item.post), total: scored.length };
}
