import React from 'react';
import type { Metadata } from 'next';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { CartView } from '@/app/components/boutique/CartView';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

interface Props {
    params: Promise<{ locale: string }>;
}

function resolveLocale(raw: string): Locale {
    return isLocale(raw) ? raw : 'fr';
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale: raw } = await params;
    const locale = resolveLocale(raw);
    const dict = getDictionary(locale);
    return {
        title: dict.boutique.cart,
        robots: { index: false, follow: true },
    };
}

export default async function BoutiqueCartPage({ params }: Props) {
    const { locale: raw } = await params;
    const locale = resolveLocale(raw);
    const dict = getDictionary(locale);
    const b = dict.boutique;

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <section className="bg-brand-blue text-white py-10 mb-8">
                    <div className="container mx-auto px-4">
                        <Breadcrumb
                            tone="onDark"
                            items={[
                                { label: dict.common.home, href: `/${locale}` },
                                { label: b.title, href: `/${locale}/boutique` },
                                { label: b.cart },
                            ]}
                        />
                        <h1 className="text-3xl md:text-5xl font-degular font-bold">{b.cart}</h1>
                    </div>
                </section>
                <section className="container mx-auto max-w-5xl px-4 pb-12">
                    <CartView locale={locale} />
                </section>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
