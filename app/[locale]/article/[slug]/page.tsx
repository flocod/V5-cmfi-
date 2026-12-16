import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Eye, ListChecks } from 'lucide-react';
import { incrementAndGetViews } from '@/lib/views';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { StandardCard } from '@/app/components/blog/Cards';
import { SectionHeader } from '@/app/components/blog/SectionHeader';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { ShareButtons } from '@/app/components/blog/ShareButtons';
import { ListenPlayer } from '@/app/components/blog/ListenPlayer';
import { JsonLd } from '@/app/components/JsonLd';
import { isAudioConfigured, isNarratable, narrationText } from '@/lib/audio';
import { absoluteUrl, alternatesFor, breadcrumbJsonLd, newsArticleJsonLd } from '@/lib/seo';
import {
    absoluteImage,
    absolutizeHtml,
    ogImageUrl,
    formatDate,
    formatRelative,
    getAdjacentPosts,
    getPostBySlug,
    getRelatedPosts,
    getSameTopicPosts,
    type GhostPost,
    postToNewsItem,
    stripHtml,
} from '@/lib/ghost';
import { isLocale, t, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localizeListsMeta, localizePost, localizePostMeta } from '@/lib/localize';

interface Props {
    params: Promise<{ locale: string; slug: string }>;
}

function resolveLocale(raw: string): Locale {
    return isLocale(raw) ? raw : 'fr';
}

/** Sépare une liste <ul> placée en tête du contenu (« L'essentiel ») du reste du HTML. */
function splitLeadingList(html: string): { list: string; rest: string } | null {
    const lead = html.trimStart();
    if (!/^<ul[\s>]/i.test(lead)) return null;
    const tags = /<\/?ul\b[^>]*>/gi;
    let depth = 0;
    let match: RegExpExecArray | null;
    while ((match = tags.exec(lead))) {
        depth += match[0].startsWith('</') ? -1 : 1;
        if (depth === 0) {
            return { list: lead.slice(0, tags.lastIndex), rest: lead.slice(tags.lastIndex).trimStart() };
        }
    }
    return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale: rawLocale, slug } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const post = await getPostBySlug(slug);
    if (!post) return { title: dict.article.notFound };
    const local = await localizePostMeta(post, locale);
    const description =
        locale === 'en'
            ? stripHtml(local.custom_excerpt || local.excerpt).slice(0, 160)
            : post.meta_description || stripHtml(post.custom_excerpt || post.excerpt).slice(0, 160);
    const shareImage = ogImageUrl(absoluteImage(post.feature_image));
    return {
        title: local.meta_title || local.title,
        description,
        openGraph: {
            title: local.title,
            description,
            url: `https://cmfidouala.com/${locale}/article/${post.slug}`,
            type: 'article',
            locale: locale === 'en' ? 'en_US' : 'fr_FR',
            publishedTime: post.published_at ?? undefined,
            images: shareImage ? [{ url: shareImage, alt: local.title }] : undefined,
        },
        twitter: {
            card: 'summary_large_image',
            title: local.title,
            description,
            images: shareImage ? [shareImage] : undefined,
        },
        alternates: alternatesFor(locale, `/article/${post.slug}`),
    };
}

export default async function ArticlePage({ params }: Props) {
    const { locale: rawLocale, slug } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const rawPost = await getPostBySlug(slug);
    if (!rawPost) notFound();

    // Traduction automatique du contenu éditorial (fr → en), mise en cache
    const post = await localizePost(rawPost, locale);

    // Compteur de vues (incrémenté à chaque consultation, initialisé avec l'historique du site)
    const views = await incrementAndGetViews(rawPost.slug);

    // Articles liés, « Sur le même sujet » et précédent/suivant — traduits si locale EN (un seul lot)
    const [relatedRaw, sameTopicRaw, adjacentRaw] = await Promise.all([
        getRelatedPosts(rawPost, 3),
        getSameTopicPosts(rawPost, 12),
        getAdjacentPosts(rawPost),
    ]);
    const adjacentList = [adjacentRaw.prev, adjacentRaw.next].filter((p): p is GhostPost => Boolean(p));
    const shown = new Set<string>([
        rawPost.id,
        ...relatedRaw.map((p) => p.id),
        ...adjacentList.map((p) => p.id),
    ]);
    const sameTopicBase = sameTopicRaw.filter((p) => !shown.has(p.id)).slice(0, 4);
    const [related, sameTopic, adjacentL] = await localizeListsMeta(
        [relatedRaw, sameTopicBase, adjacentList],
        locale,
    );
    const adjacentById = new Map(adjacentL.map((p) => [p.id, p]));
    const prev = adjacentRaw.prev ? adjacentById.get(adjacentRaw.prev.id) ?? adjacentRaw.prev : null;
    const next = adjacentRaw.next ? adjacentById.get(adjacentRaw.next.id) ?? adjacentRaw.next : null;

    // Chapô, « L'essentiel » (liste à puces placée en tête d'article) et temps de lecture estimé
    const lead = (post.custom_excerpt || post.excerpt || '').trim();
    const rawHtml = post.html || '';
    const split = splitLeadingList(rawHtml);
    const essentialHtml = split?.list ?? '';
    const bodyHtml = split ? split.rest : rawHtml;
    const words = stripHtml(rawHtml).split(/\s+/).filter(Boolean).length;
    const readMinutes = Math.max(1, Math.round(words / 200));

    const featureImage = absoluteImage(post.feature_image);
    const tag = post.primary_tag;

    // Lecteur « Écouter l'article » : affiché seulement si Piper est installé et le texte narratable
    const audioEnabled = isAudioConfigured(locale) && isNarratable(narrationText(post));

    const articleUrl = absoluteUrl(`/${locale}/article/${post.slug}`);
    const breadcrumbItems = [
        { label: dict.common.home, href: `/${locale}` },
        ...(tag ? [{ label: tag.name, href: `/${locale}/rubrique/${tag.slug}` }] : []),
        { label: post.title },
    ];

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <article className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
                    <JsonLd
                        data={{
                            '@context': 'https://schema.org',
                            '@graph': [
                                newsArticleJsonLd(post, locale),
                                breadcrumbJsonLd(
                                    breadcrumbItems.map((item) => ({
                                        name: item.label,
                                        url: item.href ? absoluteUrl(item.href) : articleUrl,
                                    })),
                                ),
                            ],
                        }}
                    />
                    <Breadcrumb items={breadcrumbItems} />

                    <h1 className="text-3xl md:text-5xl font-degular font-bold leading-tight text-gray-900 dark:text-gray-100 mb-4">
                        {post.title}
                    </h1>

                    {lead && (
                        <p className="mb-4 text-lg font-medium leading-snug text-gray-700 dark:text-gray-200 md:text-xl">
                            {lead}
                        </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 font-medium mb-6 border-b border-gray-100 dark:border-neutral-800 pb-4">
                        <span className="italic">{formatDate(post.published_at, locale)}</span>
                        {post.primary_author && (
                            <span>
                                {dict.common.by}{' '}
                                <Link
                                    href={`/${locale}/auteur/${post.primary_author.slug}`}
                                    className="underline-offset-2 transition-colors duration-150 hover:text-brand-blue hover:underline dark:hover:text-blue-400"
                                >
                                    {post.primary_author.name}
                                </Link>
                            </span>
                        )}
                        <span>{t(dict.common.readingTime, { n: readMinutes })}</span>
                        <span
                            className="inline-flex items-center gap-1"
                            aria-label={dict.common.views}
                            title={dict.common.views}
                        >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            {views.toLocaleString(locale === 'en' ? 'en-GB' : 'fr-FR')}
                        </span>
                    </div>

                    {audioEnabled && (
                        <ListenPlayer src={`/api/audio/${locale}/${rawPost.slug}`} labels={dict.article.listen} />
                    )}

                    {featureImage && (
                        <div className="relative mb-8 rounded-sm overflow-hidden aspect-[16/9]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={featureImage} alt={post.title} className="w-full h-full object-cover" />
                        </div>
                    )}

                    {essentialHtml && (
                        <aside className="mb-8 rounded-sm border-l-4 border-brand-blue bg-blue-50/70 p-5 dark:border-blue-400 dark:bg-neutral-900">
                            <h2 className="mb-2 flex items-center gap-2 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100">
                                <ListChecks size={18} className="text-brand-blue dark:text-blue-400" aria-hidden="true" />
                                {dict.article.keyPoints}
                            </h2>
                            <div
                                className="ghost-content"
                                dangerouslySetInnerHTML={{ __html: absolutizeHtml(essentialHtml) }}
                            />
                        </aside>
                    )}

                    <div
                        className="ghost-content"
                        dangerouslySetInnerHTML={{ __html: absolutizeHtml(bodyHtml) }}
                    />

                    <ShareButtons
                        title={post.title}
                        labels={{
                            title: dict.article.share,
                            shareOn: dict.article.shareOn,
                            copy: dict.article.copyLink,
                            copied: dict.article.copied,
                            native: dict.article.shareNative,
                        }}
                    />

                    {post.tags && post.tags.filter((tg) => tg.visibility === 'public').length > 0 && (
                        <div className="mt-10 pt-6 border-t border-gray-100 dark:border-neutral-800 flex flex-wrap gap-2">
                            {post.tags.filter((tg) => tg.visibility === 'public').map((tg) => (
                                <Link key={tg.id} href={`/${locale}/rubrique/${tg.slug}`}
                                   className="text-xs font-bold uppercase px-3 py-1 bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-300 hover:bg-brand-blue hover:text-white transition-colors">
                                    #{tg.name}
                                </Link>
                            ))}
                        </div>
                    )}
                    {sameTopic.length > 0 && (
                        <nav
                            aria-labelledby="same-topic-heading"
                            className="mt-10 rounded-sm border border-gray-200 p-5 dark:border-neutral-800"
                        >
                            <h2
                                id="same-topic-heading"
                                className="mb-3 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100"
                            >
                                {dict.article.sameTopic}
                            </h2>
                            <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
                                {sameTopic.map((p) => (
                                    <li key={p.id} className="py-3 first:pt-0 last:pb-0">
                                        <Link href={`/${locale}/article/${p.slug}`} className="group block">
                                            <span className="block font-condensed text-base font-bold leading-snug text-gray-900 transition-colors duration-150 group-hover:text-brand-blue line-clamp-2 dark:text-gray-100 dark:group-hover:text-blue-400">
                                                {p.title}
                                            </span>
                                            <span className="mt-1 block text-[11px] font-bold uppercase tracking-widest text-gray-400">
                                                {formatRelative(p.published_at, locale)}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    )}
                    {(prev || next) && (
                        <nav
                            aria-label={`${dict.article.prev} / ${dict.article.next}`}
                            className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2"
                        >
                            {prev ? (
                                <Link
                                    href={`/${locale}/article/${prev.slug}`}
                                    className="group rounded-sm border border-gray-200 p-4 transition-colors duration-150 hover:border-brand-blue dark:border-neutral-800 dark:hover:border-blue-400"
                                >
                                    <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-400">
                                        <span aria-hidden="true">←</span> {dict.article.prev}
                                    </span>
                                    <span className="mt-1 block font-condensed text-base font-bold leading-snug text-gray-900 transition-colors duration-150 group-hover:text-brand-blue line-clamp-2 dark:text-gray-100 dark:group-hover:text-blue-400">
                                        {prev.title}
                                    </span>
                                </Link>
                            ) : (
                                <span className="hidden sm:block" />
                            )}
                            {next && (
                                <Link
                                    href={`/${locale}/article/${next.slug}`}
                                    className="group rounded-sm border border-gray-200 p-4 text-right transition-colors duration-150 hover:border-brand-blue dark:border-neutral-800 dark:hover:border-blue-400"
                                >
                                    <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-400">
                                        {dict.article.next} <span aria-hidden="true">→</span>
                                    </span>
                                    <span className="mt-1 block font-condensed text-base font-bold leading-snug text-gray-900 transition-colors duration-150 group-hover:text-brand-blue line-clamp-2 dark:text-gray-100 dark:group-hover:text-blue-400">
                                        {next.title}
                                    </span>
                                </Link>
                            )}
                        </nav>
                    )}
                </article>

                {related.length > 0 && (
                    <section className="container mx-auto px-4 pb-12 max-w-6xl">
                        <SectionHeader
                            title={dict.article.related}
                            href={tag ? `/${locale}/rubrique/${tag.slug}` : `/${locale}`}
                        />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {related.map((p) => (
                                <StandardCard key={p.id} item={postToNewsItem(p, locale)} />
                            ))}
                        </div>
                    </section>
                )}
            </main>
            <Footer locale={locale} />
        </div>
    );
}
