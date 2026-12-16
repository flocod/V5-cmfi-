import React from 'react';
import Link from 'next/link';
import { formatXAF, productPrice, type BoutiqueProduct } from '@/lib/medusa';
import type { Locale } from '@/lib/i18n/config';

interface BoutiqueProductCardProps {
    product: BoutiqueProduct;
    locale: Locale;
    kicker?: string;
}

/** Carte produit de la boutique (grille du catalogue). */
export const BoutiqueProductCard: React.FC<BoutiqueProductCardProps> = ({ product, locale, kicker }) => {
    const price = productPrice(product);
    const image = product.thumbnail || product.images?.[0]?.url || '';
    return (
        <Link
            href={`/${locale}/boutique/${product.handle}`}
            className="group flex h-full flex-col overflow-hidden rounded-sm border border-gray-100 bg-white transition-[transform,box-shadow] duration-200 ease-snappy hover:shadow-md active:scale-[0.98] dark:border-neutral-800 dark:bg-neutral-900"
        >
            <div className="aspect-[4/3] w-full overflow-hidden bg-gray-50 dark:bg-neutral-800">
                {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={image}
                        alt={product.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-sm font-bold uppercase tracking-widest text-gray-300 dark:text-neutral-600">
                        CMFI Douala
                    </div>
                )}
            </div>
            <div className="flex flex-1 flex-col p-4">
                {kicker && (
                    <span className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-blue dark:text-blue-400">
                        {kicker}
                    </span>
                )}
                <h3 className="mb-2 font-condensed text-lg font-bold leading-tight text-gray-900 line-clamp-2 transition-colors group-hover:text-brand-blue dark:text-gray-100 dark:group-hover:text-blue-400">
                    {product.title}
                </h3>
                {price != null && (
                    <span className="mt-auto font-condensed text-base font-bold text-gray-900 dark:text-gray-100">
                        {formatXAF(price, locale)}
                    </span>
                )}
            </div>
        </Link>
    );
};
