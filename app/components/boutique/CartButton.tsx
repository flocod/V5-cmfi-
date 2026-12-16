"use client";

import React from 'react';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { useCartStore } from '@/app/store/useCartStore';
import { localePath, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useMounted } from './useMounted';

/** Icône panier du header avec badge du nombre d'articles. */
export const CartButton: React.FC<{ locale: Locale }> = ({ locale }) => {
    const itemCount = useCartStore((s) => s.itemCount);
    const mounted = useMounted();
    const dict = getDictionary(locale);

    return (
        <Link
            href={localePath(locale, '/boutique/panier')}
            aria-label={dict.boutique.cart}
            title={dict.boutique.cart}
            className="flex hover:text-accent dark:hover:text-blue-400 items-center justify-center cursor-pointer transition-[color,transform] duration-150 ease-snappy active:scale-90"
        >
            <span className="relative inline-flex">
                <ShoppingBag size={18} aria-hidden="true" />
                {mounted && itemCount > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-red px-1 text-[10px] font-bold leading-none text-white">
                        {itemCount > 99 ? '99+' : itemCount}
                    </span>
                )}
            </span>
        </Link>
    );
};
