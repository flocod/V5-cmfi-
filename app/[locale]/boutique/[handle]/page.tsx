import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { AddToCart } from '@/app/components/boutique/AddToCart';
import { PRODUCT_FIELDS, getRegionId, sdk, type BoutiqueProduct } from '@/lib/medusa';
import { alternatesFor } from '@/lib/seo';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

interface Props {
    params: Promise<{ locale: string; handle: string }>;
}

function resolveLocale(raw: string): Locale {
    return isLocale(raw) ? raw : 'fr';
}

export const dynamic = 'force-dynamic';

async function getProduct(handle: string): Promise<BoutiqueProduct | null> {
    try {
        const regionId = await getRegionId();
        const res = await sdk.store.product.list({
            handle,
            limit: 1,
            region_id: regionId,
            fields: PRODUCT_FIELDS,
        });
        return ((res as unknown as { products?: BoutiqueProduct[] }).products ?? [])[0] ?? null;
    } catch {
        return null;
    }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { locale: raw, handle } = await params;
    const locale = resolveLocale(raw);
    const dict = getDictionary(locale);
    const product = await getProduct(handle);
    if (!product) return { title: dict.boutique.title };
    return {
        title: product.title,
        description: (product.description || dict.boutique.subtitle).slice(0, 160),
        alternates: alternatesFor(locale, `/boutique/${product.handle}`),
        openGraph: {
            title: product.title,
            description: (product.description || dict.boutique.subtitle).slice(0, 160),
            images: product.thumbnail ? [{ url: product.thumbnail, alt: product.title }] : undefined,
        },
    };
}

export default async function BoutiqueProductPage({ params }: Props) {
    const { locale: raw, handle } = await params;
    const locale = resolveLocale(raw);
    const dict = getDictionary(locale);
    const b = dict.boutique;

    const product = await getProduct(handle);
    if (!product) notFound();

    const images = (product.images ?? []).map((img) => img.url).filter(Boolean);
    const mainImage = images[0] || product.thumbnail || '';

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <article className="container mx-auto max-w-5xl px-4 py-8 md:py-12">
                    <Breadcrumb
                        items={[
                            { label: dict.common.home, href: `/${locale}` },
                            { label: b.title, href: `/${locale}/boutique` },
                            { label: product.title },
                        ]}
                    />

                    <div className="grid gap-8 md:grid-cols-2 md:gap-12">
                        {/* Visuel */}
                        <div>
                            <div className="aspect-[4/3] w-full overflow-hidden rounded-sm bg-gray-50 dark:bg-neutral-900">
                                {mainImage ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={mainImage} alt={product.title} className="h-full w-full object-cover" />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-sm font-bold uppercase tracking-widest text-gray-300 dark:text-neutral-600">
                                        CMFI Douala
                                    </div>
                                )}
                            </div>
                            {images.length > 1 && (
                                <div className="mt-3 grid grid-cols-4 gap-2">
                                    {images.slice(0, 8).map((url) => (
                                        <div key={url} className="aspect-square overflow-hidden rounded-sm bg-gray-50 dark:bg-neutral-900">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={url} alt={product.title} className="h-full w-full object-cover" loading="lazy" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Infos */}
                        <div>
                            <span className="text-xs font-bold uppercase tracking-widest text-brand-blue dark:text-blue-400">
                                {b.title}
                            </span>
                            <h1 className="mt-1 font-degular text-3xl font-bold leading-tight text-gray-900 md:text-4xl dark:text-gray-100">
                                {product.title}
                            </h1>
                            {product.subtitle && (
                                <p className="mt-2 text-base text-gray-600 dark:text-gray-300">{product.subtitle}</p>
                            )}
                            {product.description && (
                                <div className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-gray-600 dark:text-gray-300">
                                    {product.description}
                                </div>
                            )}

                            <AddToCart product={product} locale={locale} />

                            <Link
                                href={`/${locale}/boutique`}
                                className="mt-8 inline-block text-sm font-medium text-brand-blue hover:underline dark:text-blue-400"
                            >
                                ← {b.backToShop}
                            </Link>
                        </div>
                    </div>
                </article>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
