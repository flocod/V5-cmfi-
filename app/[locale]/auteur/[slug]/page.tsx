import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { User } from 'lucide-react';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { StandardCard } from '@/app/components/blog/Cards';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { JsonLd } from '@/app/components/JsonLd';
import { absoluteImage, getAuthorBySlug, getPosts, postToNewsItem } from '@/lib/ghost';
import { absoluteUrl, alternatesFor, breadcrumbJsonLd } from '@/lib/seo';
import { localizeListsMeta } from '@/lib/localize';
import { translateText } from '@/lib/translate';
import { isLocale, t, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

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
    const author = await getAuthorBySlug(slug);
    if (!author) return { title: locale === 'en' ? 'Author not found' : 'Auteur introuvable' };
    const count = author.count?.posts ?? 0;
    const description =
        (author.bio && (locale === 'en' ? await translateText(author.bio, 'en', 'text') : author.bio)) ||
        `${author.name} — ${count === 1 ? dict.author.postOne : t(dict.author.posts, { n: count })} — CMFI Douala`;
    return {
        title: author.name,
        description,
        openGraph: {
            title: author.name,
            description,
            url: `https://cmfidouala.com/${locale}/auteur/${author.slug}`,
            images: [{ url: '/og-default.png', width: 1200, height: 630, alt: author.name }],
        },
        alternates: alternatesFor(locale, `/auteur/${author.slug}`),
    };
}

export default async function AuthorPage({ params, searchParams }: Props) {
    const { locale: rawLocale, slug } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const { page: pageParam } = await searchParams;
    const page = Math.max(1, parseInt(pageParam ?? '1', 10) || 1);

    const author = await getAuthorBySlug(slug);
    if (!author) notFound();

    let posts: Awaited<ReturnType<typeof getPosts>>['posts'] = [];
    let pagination: Awaited<ReturnType<typeof getPosts>>['pagination'];
    try {
        const res = await getPosts({ limit: PAGE_SIZE, page, filter: `author:'${author.slug}'` });
        posts = res.posts;
        pagination = res.pagination;
    } catch {
        posts = [];
    }
    // Ghost renvoie 200 avec une pagination aberrante au-delà de la dernière page
    if (pagination && page > Math.max(1, pagination.pages)) notFound();
    [posts] = await localizeListsMeta([posts], locale);

    const avatar = absoluteImage(author.profile_image);
    const total = author.count?.posts ?? pagination?.total ?? 0;
    const bio = author.bio ? (locale === 'en' ? await translateText(author.bio, 'en', 'text') : author.bio) : '';

    const authorUrl = absoluteUrl(`/${locale}/auteur/${author.slug}`);
    const breadcrumbItems = [{ label: dict.common.home, href: `/${locale}` }, { label: author.name }];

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
                                url: item.href ? absoluteUrl(item.href) : authorUrl,
                            })),
                        ),
                    }}
                />
                <section className="bg-brand-blue text-white py-10 mb-8">
                    <div className="container mx-auto px-4">
                        <Breadcrumb tone="onDark" items={breadcrumbItems} />
                        <div className="flex items-center gap-4">
                            {avatar ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={avatar} alt={author.name} className="h-16 w-16 rounded-full object-cover" />
                            ) : (
                                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15">
                                    <User size={28} aria-hidden="true" />
                                </span>
                            )}
                            <div>
                                <p className="text-xs font-bold uppercase tracking-widest text-blue-200">
                                    {total === 1 ? dict.author.postOne : t(dict.author.posts, { n: total })}
                                </p>
                                <h1 className="text-3xl md:text-4xl font-degular font-bold">{author.name}</h1>
                                {bio && <p className="mt-1 max-w-2xl text-blue-100">{bio}</p>}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="container mx-auto px-4 pb-12">
                    {posts.length === 0 ? (
                        <p className="italic text-gray-500 dark:text-gray-400">{dict.author.empty}</p>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
                            {posts.map((p) => (
                                <StandardCard key={p.id} item={postToNewsItem(p, locale)} />
                            ))}
                        </div>
                    )}

                    {pagination && pagination.pages > 1 && (
                        <div className="mt-10 flex items-center justify-center gap-4">
                            {pagination.prev ? (
                                <Link
                                    href={`/${locale}/auteur/${author.slug}?page=${pagination.prev}`}
                                    className="border border-gray-200 px-4 py-2 text-sm font-bold uppercase transition duration-150 ease-snappy hover:bg-brand-blue hover:text-white active:scale-[0.97] dark:border-neutral-700 dark:hover:bg-blue-700"
                                >
                                    {dict.rubrique.previous}
                                </Link>
                            ) : null}
                            <span className="text-sm font-medium text-gray-400">
                                {t(dict.rubrique.pageOf, { page: pagination.page, pages: pagination.pages })}
                            </span>
                            {pagination.next ? (
                                <Link
                                    href={`/${locale}/auteur/${author.slug}?page=${pagination.next}`}
                                    className="border border-gray-200 px-4 py-2 text-sm font-bold uppercase transition duration-150 ease-snappy hover:bg-brand-blue hover:text-white active:scale-[0.97] dark:border-neutral-700 dark:hover:bg-blue-700"
                                >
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
