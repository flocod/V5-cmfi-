import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { absolutizeHtml, getPageBySlug, stripHtml } from '@/lib/ghost';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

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
    return {
        title: page.meta_title || page.title,
        description: page.meta_description || stripHtml(page.custom_excerpt || page.excerpt).slice(0, 160),
    };
}

export default async function GhostPage({ params }: Props) {
    const { locale: rawLocale, slug } = await params;
    const locale = resolveLocale(rawLocale);
    const dict = getDictionary(locale);
    const page = await getPageBySlug(slug);
    if (!page) notFound();

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <article className="container mx-auto px-4 py-8 md:py-12 max-w-3xl">
                    <Breadcrumb items={[{ label: dict.common.home, href: `/${locale}` }, { label: page.title }]} />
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
