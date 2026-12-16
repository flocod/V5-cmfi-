import type { Locale } from './i18n/config';
import type { GhostPost, GhostTag } from './ghost';
import { translateText, translateTextStrict, translateMany } from './translate';

/**
 * Localisation du contenu éditorial (rédigé en français) pour la version anglaise.
 * Utilise la traduction automatique (LibreTranslate) — en français, renvoie tel quel.
 */

/** Traduit les champs éditoriaux complets d'un post (titre, HTML, extraits). */
export async function localizePost(post: GhostPost, locale: Locale): Promise<GhostPost> {
    if (locale !== 'en' || !post) return post;
    const [title, html, custom_excerpt, excerpt] = await Promise.all([
        translateText(post.title, 'en', 'text'),
        post.html ? translateText(post.html, 'en', 'html') : Promise.resolve(post.html),
        post.custom_excerpt ? translateText(post.custom_excerpt, 'en', 'text') : Promise.resolve(post.custom_excerpt),
        post.excerpt ? translateText(post.excerpt, 'en', 'text') : Promise.resolve(post.excerpt),
    ]);
    return { ...post, title, html, custom_excerpt, excerpt };
}

/** Variante légère (métadonnées) : titre + description seulement. */
export async function localizePostMeta(post: GhostPost, locale: Locale): Promise<GhostPost> {
    if (locale !== 'en' || !post) return post;
    const descSource = post.custom_excerpt || post.excerpt || '';
    const [title, desc] = await Promise.all([
        translateText(post.title, 'en', 'text'),
        descSource ? translateText(descSource, 'en', 'text') : Promise.resolve(descSource),
    ]);
    return { ...post, title, custom_excerpt: desc || post.custom_excerpt, excerpt: desc || post.excerpt };
}

/**
 * Traduction stricte pour la synthèse audio : titre + HTML seulement.
 * Renvoie null si la traduction échoue (on ne synthétise jamais du français sous la locale en).
 */
export async function localizePostForAudio(post: GhostPost, locale: Locale): Promise<GhostPost | null> {
    if (locale !== 'en' || !post) return post;
    const [title, html] = await Promise.all([
        translateTextStrict(post.title, 'en', 'text'),
        post.html ? translateTextStrict(post.html, 'en', 'html') : Promise.resolve(post.html),
    ]);
    if (title === null || (post.html && html === null)) return null;
    return { ...post, title, html: html ?? post.html };
}

/**
 * Traduit titre + extrait pour des listes de posts (cartes d'accueil, rubriques,
 * articles liés). Regroupe tout en un seul lot pour limiter les appels.
 */
export async function localizeListsMeta(lists: GhostPost[][], locale: Locale): Promise<GhostPost[][]> {
    if (locale !== 'en') return lists;

    const unique = new Map<string, GhostPost>();
    lists.forEach((list) => list.forEach((p) => { if (!unique.has(p.id)) unique.set(p.id, p); }));
    const posts = Array.from(unique.values());
    if (posts.length === 0) return lists;

    const texts: string[] = [];
    const refs: Array<{ index: number; field: 'title' | 'custom_excerpt' | 'excerpt' }> = [];
    posts.forEach((p, index) => {
        if (p.title) {
            texts.push(p.title);
            refs.push({ index, field: 'title' });
        }
        const desc = p.custom_excerpt || p.excerpt;
        if (desc) {
            texts.push(desc);
            refs.push({ index, field: p.custom_excerpt ? 'custom_excerpt' : 'excerpt' });
        }
    });

    const translated = await translateMany(texts, 'en', 'text');
    const localized = posts.map((p) => ({ ...p }));
    refs.forEach((ref, k) => {
        localized[ref.index] = { ...localized[ref.index], [ref.field]: translated[k] };
    });

    const byId = new Map(localized.map((p) => [p.id, p]));
    return lists.map((list) => list.map((p) => byId.get(p.id) ?? p));
}

/** Traduit uniquement les titres de listes de posts (résultats de recherche : pas d'extrait affiché). */
export async function localizeListsTitles(lists: GhostPost[][], locale: Locale): Promise<GhostPost[][]> {
    if (locale !== 'en') return lists;
    const unique = new Map<string, GhostPost>();
    lists.forEach((list) => list.forEach((p) => {
        if (!unique.has(p.id)) unique.set(p.id, p);
    }));
    const posts = Array.from(unique.values());
    if (posts.length === 0) return lists;
    const translated = await translateMany(posts.map((p) => p.title), 'en', 'text');
    const byId = new Map(posts.map((p, i) => [p.id, { ...p, title: translated[i] }]));
    return lists.map((list) => list.map((p) => byId.get(p.id) ?? p));
}

/** Traduit la description d'un tag (en-tête de rubrique). */
export async function localizeTag(tag: GhostTag | null, locale: Locale): Promise<GhostTag | null> {
    if (!tag || locale !== 'en' || !tag.description) return tag;
    return { ...tag, description: await translateText(tag.description, 'en', 'text') };
}
