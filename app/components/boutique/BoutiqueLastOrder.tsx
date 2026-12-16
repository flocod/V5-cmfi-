"use client";

import React from 'react';
import Link from 'next/link';
import { PackageCheck } from 'lucide-react';
import { useCartStore } from '@/app/store/useCartStore';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useMounted } from './useMounted';

/** Bandeau « Vous avez une commande en cours » (retour de paiement carte, suivi). */
export const BoutiqueLastOrder: React.FC<{ locale: Locale }> = ({ locale }) => {
    const lastOrderId = useCartStore((s) => s.lastOrderId);
    const mounted = useMounted();
    const dict = getDictionary(locale);

    if (!mounted || !lastOrderId) return null;

    return (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm dark:border-blue-900 dark:bg-neutral-900">
            <span className="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
                <PackageCheck size={18} className="text-brand-blue dark:text-blue-400" aria-hidden="true" />
                {dict.boutique.lastOrderBanner}
            </span>
            <Link
                href={`/${locale}/boutique/confirmation/${lastOrderId}`}
                className="font-bold text-brand-blue underline-offset-2 hover:underline dark:text-blue-400"
            >
                {dict.boutique.confirmationTracking} →
            </Link>
        </div>
    );
};
