import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { JsonLd } from '@/app/components/JsonLd';
import { absolutizeHtml, getPageBySlug, stripHtml } from '@/lib/ghost';
import { absoluteUrl, alternatesFor, breadcrumbJsonLd } from '@/lib/seo';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localizePost, localizePostMeta } from '@/lib/localize';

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
    const page = await getPageBySlug(slug);
    if (!page) return { title: dict.page.notFound };
    const local = await localizePostMeta(page, locale);
    const description =
        locale === 'en'
            ? stripHtml(local.custom_excerpt || local.excerpt).slice(0, 160)
            : page.meta_description || stripHtml(page.custom_excerpt || page.excerpt).slice(0, 160);
    return {
        title: local.meta_title || local.title,
        description,
        openGraph: {
            title: local.title,
            description,
            url: `https://cmfidouala.com/${locale}/page/${page.slug}`,
            images: [{ url: '/og-default.png', width: 1200, height: 630, alt: 'CMFI Douala' }],
        },
        alternates: alternatesFor(locale, `/page/${page.slug}`),
    };
}

export default async function GhostPage({ params }: Props) {
    const { locale: rawLocale, slug } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const rawPage = await getPageBySlug(slug);
    if (!rawPage) notFound();
    const page = await localizePost(rawPage, locale);

    const pageUrl = absoluteUrl(`/${locale}/page/${page.slug}`);
    const breadcrumbItems = [{ label: dict.common.home, href: `/${locale}` }, { label: page.title }];

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <article className="container mx-auto px-4 py-8 md:py-12 max-w-3xl">
                    <JsonLd
                        data={{
                            '@context': 'https://schema.org',
                            ...breadcrumbJsonLd(
                                breadcrumbItems.map((item) => ({
                                    name: item.label,
                                    url: item.href ? absoluteUrl(item.href) : pageUrl,
                                })),
                            ),
                        }}
                    />
                    <Breadcrumb items={breadcrumbItems} />
                    <h1 className="text-3xl md:text-5xl font-degular font-bold leading-tight text-gray-900 dark:text-gray-100 mb-8">
                        {page.title}
                    </h1>
                    <div
                        className="ghost-content"
                        dangerouslySetInnerHTML={{ __html: absolutizeHtml(page.html) }}
                    />
                </article>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
