import React from 'react';
import type { Metadata } from 'next';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { BoutiqueProductCard } from '@/app/components/boutique/BoutiqueProductCard';
import { BoutiqueLastOrder } from '@/app/components/boutique/BoutiqueLastOrder';
import { PRODUCT_FIELDS, getRegionId, sdk, type BoutiqueProduct } from '@/lib/medusa';
import { alternatesFor } from '@/lib/seo';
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
        title: dict.boutique.title,
        description: dict.boutique.subtitle,
        alternates: alternatesFor(locale, '/boutique'),
    };
}

export default async function BoutiquePage({ params }: Props) {
    const { locale: raw } = await params;
    const locale = resolveLocale(raw);
    const dict = getDictionary(locale);
    const b = dict.boutique;

    let products: BoutiqueProduct[] = [];
    let unavailable = false;
    try {
        const regionId = await getRegionId();
        const res = await sdk.store.product.list({ limit: 100, region_id: regionId, fields: PRODUCT_FIELDS });
        products = ((res as unknown as { products?: BoutiqueProduct[] }).products ?? []) as BoutiqueProduct[];
    } catch {
        unavailable = true;
    }

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <section className="bg-brand-blue text-white py-10 mb-8">
                    <div className="container mx-auto px-4">
                        <Breadcrumb
                            tone="onDark"
                            items={[{ label: dict.common.home, href: `/${locale}` }, { label: b.title }]}
                        />
                        <h1 className="text-3xl md:text-5xl font-degular font-bold">{b.title}</h1>
                        <p className="mt-2 max-w-2xl text-blue-100">{b.subtitle}</p>
                    </div>
                </section>

                <section className="container mx-auto px-4 pb-12">
                    <BoutiqueLastOrder locale={locale} />
                    {unavailable ? (
                        <p className="italic text-gray-500 dark:text-gray-400">{b.unavailable}</p>
                    ) : products.length === 0 ? (
                        <p className="italic text-gray-500 dark:text-gray-400">{b.empty}</p>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 md:gap-8 lg:grid-cols-4">
                            {products.map((p) => (
                                <BoutiqueProductCard key={p.id} product={p} locale={locale} />
                            ))}
                        </div>
                    )}
                </section>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
