/**
 * SEO : URL de base, alternates (canonical + hreflang + RSS) et données structurées JSON-LD.
 */
import type { Metadata } from 'next';
import type { GhostPost } from './ghost';
import type { Locale } from './i18n/config';

export const SITE_URL = 'https://cmfidouala.com';
export const SITE_NAME = 'CMFI Douala';

export function absoluteUrl(path: string): string {
    if (path.startsWith('http')) return path;
    return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * Canonical + hreflang fr/en/x-default + lien RSS pour une page.
 * `path` est le chemin sans locale (ex. '' pour l'accueil, '/article/slug').
 */
export function alternatesFor(locale: Locale, path: string): NonNullable<Metadata['alternates']> {
    const clean = path === '/' ? '' : path;
    const fr = `${SITE_URL}/fr${clean}`;
    const en = `${SITE_URL}/en${clean}`;
    return {
        canonical: `${SITE_URL}/${locale}${clean}`,
        languages: { fr, en, 'x-default': fr },
        types: { 'application/rss+xml': `${SITE_URL}/${locale}/rss.xml` },
    };
}

export function escapeXml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

// --- JSON-LD ---

const ORG_ID = `${SITE_URL}/#organization`;
const LOGO_URL = `${SITE_URL}/icons/icon-512.png`;

export function organizationJsonLd() {
    return {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: SITE_NAME,
        alternateName: 'Communauté Missionnaire Chrétienne Internationale de Douala',
        url: SITE_URL,
        logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 },
        email: 'contact@cmfidouala.com',
        address: { '@type': 'PostalAddress', addressLocality: 'Douala', addressCountry: 'CM' },
        sameAs: ['https://web.facebook.com/Rtvcdoual'],
    };
}

export function websiteJsonLd(locale: Locale) {
    return {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/${locale}#website`,
        name: SITE_NAME,
        url: `${SITE_URL}/${locale}`,
        inLanguage: locale === 'en' ? 'en' : 'fr-FR',
        publisher: { '@id': ORG_ID },
        potentialAction: {
            '@type': 'SearchAction',
            target: {
                '@type': 'EntryPoint',
                urlTemplate: `${SITE_URL}/${locale}/recherche?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
        },
    };
}

export function newsArticleJsonLd(post: GhostPost, locale: Locale): Record<string, unknown> {
    const url = `${SITE_URL}/${locale}/article/${post.slug}`;
    const description = (post.custom_excerpt || post.excerpt || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 300);
    const authorName = post.primary_author?.name?.trim();
    const keywords = (post.tags ?? [])
        .filter((t) => t.visibility === 'public')
        .map((t) => t.name);
    return {
        '@type': 'NewsArticle',
        '@id': `${url}#article`,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        url,
        headline: post.title,
        description: description || undefined,
        image: post.feature_image ? [post.feature_image] : undefined,
        datePublished: post.published_at ?? undefined,
        dateModified: post.updated_at ?? post.published_at ?? undefined,
        inLanguage: locale === 'en' ? 'en' : 'fr-FR',
        articleSection: post.primary_tag?.name,
        keywords: keywords.length ? keywords.join(', ') : undefined,
        author: authorName
            ? [
                  {
                      '@type': 'Person',
                      name: authorName,
                      url: post.primary_author ? `${SITE_URL}/${locale}/auteur/${post.primary_author.slug}` : undefined,
                  },
              ]
            : [{ '@type': 'Organization', '@id': ORG_ID }],
        publisher: {
            '@type': 'Organization',
            '@id': ORG_ID,
            name: SITE_NAME,
            logo: { '@type': 'ImageObject', url: LOGO_URL },
        },
    };
}

export function breadcrumbJsonLd(items: Array<{ name: string; url?: string }>): Record<string, unknown> {
    return {
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            ...(item.url ? { item: item.url } : {}),
        })),
    };
}
