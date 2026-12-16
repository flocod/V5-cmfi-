import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { JsonLd } from '@/app/components/JsonLd';
import { getPosts, formatTime, type GhostPost } from '@/lib/ghost';
import { absoluteUrl, alternatesFor, breadcrumbJsonLd } from '@/lib/seo';
import { localizeListsMeta } from '@/lib/localize';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

interface Props {
    params: Promise<{ locale: string }>;
}

function resolveLocale(raw: string): Locale {
    return isLocale(raw) ? raw : 'fr';
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale: rawLocale } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    return {
        title: dict.endirect.title,
        description: dict.endirect.subtitle,
        openGraph: {
            title: dict.endirect.title,
            description: dict.endirect.subtitle,
            url: `https://cmfidouala.com/${locale}/en-direct`,
        },
        alternates: alternatesFor(locale, '/en-direct'),
    };
}

export default async function EnDirectPage({ params }: Props) {
    const { locale: rawLocale } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);

    let posts: GhostPost[] = [];
    try {
        posts = (await getPosts({ limit: 40 })).posts;
    } catch {
        posts = [];
    }
    const [localized] = await localizeListsMeta([posts], locale);

    const dayLabel = (iso: string | null) => {
        if (!iso) return '';
        return new Date(iso).toLocaleDateString(locale === 'en' ? 'en-GB' : 'fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'Africa/Douala',
        });
    };

    const directUrl = absoluteUrl(`/${locale}/en-direct`);
    const breadcrumbItems = [{ label: dict.common.home, href: `/${locale}` }, { label: dict.endirect.title }];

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
                                url: item.href ? absoluteUrl(item.href) : directUrl,
                            })),
                        ),
                    }}
                />
                <section className="bg-brand-red text-white">
                    <div className="container mx-auto px-4 max-w-3xl py-8">
                        <Breadcrumb tone="onDark" items={breadcrumbItems} />
                        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-red-100">
                            <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
                            {dict.endirect.title}
                        </p>
                        <h1 className="mt-1 text-3xl md:text-5xl font-degular font-bold">{dict.endirect.title}</h1>
                        <p className="mt-2 text-red-50">{dict.endirect.subtitle}</p>
                    </div>
                </section>

                <section className="container mx-auto px-4 max-w-3xl py-8">
                    {localized.length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400 italic">{dict.endirect.empty}</p>
                    ) : (
                        <ol className="relative ml-2 border-l-2 border-gray-100 dark:border-neutral-800">
                            {localized.map((p) => (
                                <li key={p.id} className="relative pb-7 pl-6 last:pb-0">
                                    <span
                                        className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-brand-red"
                                        aria-hidden="true"
                                    />
                                    <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                                        <span className="font-bold text-brand-red dark:text-red-400">
                                            {formatTime(p.published_at, locale)}
                                        </span>
                                        <span className="text-gray-400 italic">{dayLabel(p.published_at)}</span>
                                        {p.primary_tag && (
                                            <span className="font-bold uppercase text-brand-blue dark:text-blue-400">
                                                {p.primary_tag.name}
                                            </span>
                                        )}
                                    </div>
                                    <Link href={`/${locale}/article/${p.slug}`} className="group block">
                                        <h2 className="font-condensed text-xl md:text-2xl font-bold leading-tight text-gray-900 dark:text-gray-100 group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors">
                                            {p.title}
                                        </h2>
                                        {(p.custom_excerpt || p.excerpt) && (
                                            <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">
                                                {p.custom_excerpt || p.excerpt}
                                            </p>
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ol>
                    )}
                </section>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
