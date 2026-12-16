"use client";

import React, { useMemo, useState } from 'react';
import { Check, Loader2, ShoppingBag } from 'lucide-react';
import { addToCart } from '@/lib/boutique-cart';
import { formatXAF, type BoutiqueProduct } from '@/lib/medusa';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

type Status = 'idle' | 'adding' | 'added' | 'error';

/** Sélection de variante + quantité + bouton « Ajouter au panier ». */
export const AddToCart: React.FC<{ product: BoutiqueProduct; locale: Locale }> = ({ product, locale }) => {
    const dict = getDictionary(locale);
    const b = dict.boutique;
    const variants = useMemo(() => product.variants ?? [], [product.variants]);
    const [variantId, setVariantId] = useState<string>(variants[0]?.id ?? '');
    const [quantity, setQuantity] = useState(1);
    const [status, setStatus] = useState<Status>('idle');

    const variant = variants.find((v) => v.id === variantId) ?? variants[0];
    const price = variant?.calculated_price?.calculated_amount ?? null;

    const onAdd = async () => {
        if (!variant || status === 'adding') return;
        setStatus('adding');
        try {
            await addToCart(variant.id, Math.max(1, quantity));
            setStatus('added');
            setTimeout(() => setStatus((s) => (s === 'added' ? 'idle' : s)), 2500);
        } catch {
            setStatus('error');
        }
    };

    return (
        <div className="mt-4">
            {price != null && (
                <p className="mb-4 font-condensed text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {formatXAF(price, locale)}
                </p>
            )}

            {variants.length > 1 && (
                <div className="mb-4">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                        {b.variant}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {variants.map((v) => {
                            const active = v.id === variant?.id;
                            return (
                                <button
                                    key={v.id}
                                    type="button"
                                    onClick={() => {
                                        setVariantId(v.id);
                                        setStatus('idle');
                                    }}
                                    aria-pressed={active}
                                    className={`rounded-lg border px-3 py-1.5 text-sm font-bold transition duration-150 ease-snappy active:scale-[0.97] ${
                                        active
                                            ? 'border-brand-blue bg-brand-blue text-white'
                                            : 'border-gray-200 text-gray-700 hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:text-gray-300 dark:hover:border-blue-400 dark:hover:text-blue-400'
                                    }`}
                                >
                                    {v.title || '—'}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-lg border border-gray-200 dark:border-neutral-700">
                    <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="-"
                        className="px-3 py-2.5 text-lg font-bold text-gray-600 transition-colors hover:text-brand-blue dark:text-gray-300"
                    >
                        −
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold tabular-nums" aria-label={b.quantity}>
                        {quantity}
                    </span>
                    <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                        aria-label="+"
                        className="px-3 py-2.5 text-lg font-bold text-gray-600 transition-colors hover:text-brand-blue dark:text-gray-300"
                    >
                        +
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onAdd}
                    disabled={!variant || status === 'adding' || status === 'added'}
                    className="inline-flex flex-1 min-w-[200px] items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 py-3 text-sm font-bold text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-[0.98] disabled:opacity-70"
                >
                    {status === 'adding' ? (
                        <>
                            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                            {b.adding}
                        </>
                    ) : status === 'added' ? (
                        <>
                            <Check size={16} aria-hidden="true" />
                            {b.added}
                        </>
                    ) : (
                        <>
                            <ShoppingBag size={16} aria-hidden="true" />
                            {b.addToCart}
                        </>
                    )}
                </button>
            </div>
            <p role="alert" aria-live="polite" className={`mt-2 text-sm text-red-600 dark:text-red-400 ${status === 'error' ? '' : 'hidden'}`}>
                {b.errorGeneric}
            </p>
        </div>
    );
};
