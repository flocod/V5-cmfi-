import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { StandardCard } from '@/app/components/blog/Cards';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { JsonLd } from '@/app/components/JsonLd';
import { getPosts, getTagBySlug, postToNewsItem } from '@/lib/ghost';
import { absoluteUrl, alternatesFor, breadcrumbJsonLd } from '@/lib/seo';
import { isLocale, t, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localizeListsMeta, localizeTag } from '@/lib/localize';

interface Props {
    params: Promise<{ locale: string; slug: string }>;
    searchParams: Promise<{ page?: string }>;
}

const PAGE_SIZE = 9;

function resolveLocale(raw: string): Locale {
    return isLocale(raw) ? raw : 'fr';
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale: rawLocale, slug } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const tag = await localizeTag(await getTagBySlug(slug), locale);
    if (!tag) return { title: dict.rubrique.notFound };
    const description = tag.description || t(dict.rubrique.metaDescription, { name: tag.name });
    return {
        title: tag.name,
        description,
        openGraph: {
            title: tag.name,
            description,
            url: `https://cmfidouala.com/${locale}/rubrique/${tag.slug}`,
            images: [{ url: '/og-default.png', width: 1200, height: 630, alt: 'CMFI Douala' }],
        },
        alternates: alternatesFor(locale, `/rubrique/${tag.slug}`),
    };
}

export default async function RubriquePage({ params, searchParams }: Props) {
    const { locale: rawLocale, slug } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const { page: pageParam } = await searchParams;
    const page = Math.max(1, parseInt(pageParam ?? '1', 10) || 1);

    const tag = await localizeTag(await getTagBySlug(slug), locale);
    if (!tag) notFound();

    let posts: Awaited<ReturnType<typeof getPosts>>['posts'] = [];
    let pagination: Awaited<ReturnType<typeof getPosts>>['pagination'];
    try {
        const res = await getPosts({ limit: PAGE_SIZE, page, filter: `tag:'${slug}'` });
        posts = res.posts;
        pagination = res.pagination;
    } catch {
        posts = [];
    }
    [posts] = await localizeListsMeta([posts], locale);

    const rubriqueUrl = absoluteUrl(`/${locale}/rubrique/${tag.slug}`);
    const breadcrumbItems = [{ label: dict.common.home, href: `/${locale}` }, { label: tag.name }];

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <JsonLd
                    data={{
                        '@context': 'https://schema.org',
                        ...breadcrumbJsonLd(
                            breadcrumbItems.map((item) => ({
                                name: item.label,
                                url: item.href ? absoluteUrl(item.href) : rubriqueUrl,
                            })),
                        ),
                    }}
                />
                <section className="bg-brand-blue text-white py-10 mb-8">
                    <div className="container mx-auto px-4">
                        <Breadcrumb tone="onDark" items={breadcrumbItems} />
                        <p className="text-xs uppercase tracking-widest text-blue-200 font-bold mb-2">{dict.rubrique.label}</p>
                        <h1 className="text-3xl md:text-5xl font-degular font-bold">{tag.name}</h1>
                        {tag.description && <p className="text-blue-100 mt-2 max-w-2xl">{tag.description}</p>}
                    </div>
                </section>

                <section className="container mx-auto px-4 pb-12">
                    {posts.length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400 italic">{dict.rubrique.empty}</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                            {posts.map((p) => (
                                <StandardCard key={p.id} item={postToNewsItem(p, locale)} />
                            ))}
                        </div>
                    )}

                    {pagination && pagination.pages > 1 && (
                        <div className="flex items-center justify-center gap-4 mt-10">
                            {pagination.prev ? (
                                <Link href={`/${locale}/rubrique/${slug}?page=${pagination.prev}`}
                                   className="px-4 py-2 border border-gray-200 dark:border-neutral-700 text-sm font-bold uppercase hover:bg-brand-blue dark:hover:bg-blue-700 hover:text-white transition duration-150 ease-snappy active:scale-[0.97]">
                                    {dict.rubrique.previous}
                                </Link>
                            ) : null}
                            <span className="text-sm text-gray-400 font-medium">
                                {t(dict.rubrique.pageOf, { page: pagination.page, pages: pagination.pages })}
                            </span>
                            {pagination.next ? (
                                <Link href={`/${locale}/rubrique/${slug}?page=${pagination.next}`}
                                   className="px-4 py-2 border border-gray-200 dark:border-neutral-700 text-sm font-bold uppercase hover:bg-brand-blue dark:hover:bg-blue-700 hover:text-white transition duration-150 ease-snappy active:scale-[0.97]">
                                    {dict.rubrique.next}
                                </Link>
                            ) : null}
                        </div>
                    )}
                </section>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
