import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Eye } from 'lucide-react';
import { incrementAndGetViews } from '@/lib/views';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { StandardCard } from '@/app/components/blog/Cards';
import { SectionHeader } from '@/app/components/blog/SectionHeader';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { ShareButtons } from '@/app/components/blog/ShareButtons';
import {
    absoluteImage,
    absolutizeHtml,
    ogImageUrl,
    formatDate,
    getPostBySlug,
    getRelatedPosts,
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

    const [related] = await localizeListsMeta([await getRelatedPosts(rawPost, 3)], locale);
    const featureImage = absoluteImage(post.feature_image);
    const tag = post.primary_tag;

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <article className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
                    <Breadcrumb
                        items={[
                            { label: dict.common.home, href: `/${locale}` },
                            ...(tag ? [{ label: tag.name, href: `/${locale}/rubrique/${tag.slug}` }] : []),
                            { label: post.title },
                        ]}
                    />

                    <h1 className="text-3xl md:text-5xl font-degular font-bold leading-tight text-gray-900 dark:text-gray-100 mb-4">
                        {post.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 font-medium mb-6 border-b border-gray-100 dark:border-neutral-800 pb-4">
                        <span className="italic">{formatDate(post.published_at, locale)}</span>
                        {post.primary_author && <span>{dict.common.by} {post.primary_author.name}</span>}
                        {post.reading_time ? <span>{t(dict.common.readingTime, { n: post.reading_time })}</span> : null}
                        <span
                            className="inline-flex items-center gap-1"
                            aria-label={dict.common.views}
                            title={dict.common.views}
                        >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            {views.toLocaleString(locale === 'en' ? 'en-GB' : 'fr-FR')}
                        </span>
                    </div>

                    {featureImage && (
                        <div className="relative mb-8 rounded-sm overflow-hidden aspect-[16/9]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={featureImage} alt={post.title} className="w-full h-full object-cover" />
                        </div>
                    )}

                    <div
                        className="ghost-content"
                        dangerouslySetInnerHTML={{ __html: absolutizeHtml(post.html) }}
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
