import React from 'react';
import type { Metadata } from 'next';
import { Search as SearchIcon } from 'lucide-react';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { StandardCard } from '@/app/components/blog/Cards';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { postToNewsItem } from '@/lib/ghost';
import { localizeListsTitles } from '@/lib/localize';
import { searchPosts } from '@/lib/search';
import { alternatesFor } from '@/lib/seo';
import { isLocale, t, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

interface Props {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ q?: string | string[] }>;
}

function resolveLocale(raw: string): Locale {
    return isLocale(raw) ? raw : 'fr';
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale: rawLocale } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    return {
        title: dict.search.title,
        description: dict.search.metaDescription,
        robots: { index: false, follow: true },
        alternates: alternatesFor(locale, '/recherche'),
    };
}

export default async function SearchPage({ params, searchParams }: Props) {
    const { locale: rawLocale } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const { q: rawQ } = await searchParams;
    const q = (Array.isArray(rawQ) ? rawQ[0] : rawQ ?? '').trim().slice(0, 100);

    let results: Awaited<ReturnType<typeof searchPosts>>['posts'] = [];
    let total = 0;
    if (q) {
        try {
            const res = await searchPosts(q, { locale });
            results = res.posts;
            total = res.total;
            if (locale === 'en' && results.length > 0) {
                [results] = await localizeListsTitles([results], locale);
            }
        } catch {
            results = [];
            total = 0;
        }
    }

    const countLabel = total === 1 ? dict.search.resultsOne : t(dict.search.resultsCount, { n: total });

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <section className="bg-brand-blue text-white py-10 mb-8">
                    <div className="container mx-auto px-4">
                        <Breadcrumb
                            tone="onDark"
                            items={[{ label: dict.common.home, href: `/${locale}` }, { label: dict.search.title }]}
                        />
                        <h1 className="text-3xl md:text-5xl font-degular font-bold">{dict.search.title}</h1>
                        <form
                            action={`/${locale}/recherche`}
                            method="get"
                            role="search"
                            className="mt-5 flex max-w-xl gap-2"
                        >
                            <label htmlFor="search-q" className="sr-only">
                                {dict.search.placeholder}
                            </label>
                            <div className="relative min-w-0 flex-1">
                                <SearchIcon
                                    size={18}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    aria-hidden="true"
                                />
                                <input
                                    id="search-q"
                                    type="search"
                                    name="q"
                                    defaultValue={q}
                                    placeholder={dict.search.placeholder}
                                    autoComplete="off"
                                    className="w-full rounded-lg border border-blue-300/60 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                                />
                            </div>
                            <button
                                type="submit"
                                className="shrink-0 rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-brand-blue transition duration-150 ease-snappy hover:bg-blue-50 active:scale-[0.97]"
                            >
                                {dict.search.submit}
                            </button>
                        </form>
                    </div>
                </section>

                <section className="container mx-auto px-4 pb-12">
                    {!q ? (
                        <p className="italic text-gray-500 dark:text-gray-400">{dict.search.prompt}</p>
                    ) : (
                        <>
                            <p className="mb-6 text-sm font-medium text-gray-500 dark:text-gray-400">
                                {t(dict.search.resultsFor, { q })} — {countLabel}
                            </p>
                            {results.length === 0 ? (
                                <p className="italic text-gray-500 dark:text-gray-400">{dict.search.noResults}</p>
                            ) : (
                                <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
                                    {results.map((p) => (
                                        <StandardCard key={p.id} item={postToNewsItem(p, locale)} />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </section>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
