import React from 'react';
import type { Metadata } from 'next';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { OrderConfirmation } from '@/app/components/boutique/OrderConfirmation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

interface Props {
    params: Promise<{ locale: string; id: string }>;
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
        title: dict.boutique.confirmationTitle,
        robots: { index: false, follow: true },
    };
}

export default async function BoutiqueConfirmationPage({ params }: Props) {
    const { locale: raw, id } = await params;
    const locale = resolveLocale(raw);

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header locale={locale} />
            <main className="grow">
                <section className="container mx-auto max-w-3xl px-4 py-10 md:py-14">
                    <OrderConfirmation orderId={id} locale={locale} />
                </section>
            </main>
            <Footer locale={locale} />
        </div>
    );
}
