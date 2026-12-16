"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { retrieveCart, updateLineItem, type BoutiqueCart } from '@/lib/boutique-cart';
import { formatXAF } from '@/lib/medusa';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

/** Contenu du panier : lignes, quantités, totaux, lien vers la commande. */
export const CartView: React.FC<{ locale: Locale }> = ({ locale }) => {
    const dict = getDictionary(locale);
    const b = dict.boutique;
    const [cart, setCart] = useState<BoutiqueCart | null>(null);
    const [loading, setLoading] = useState(true);
    const [busyItem, setBusyItem] = useState<string | null>(null);

    const load = useCallback(async () => {
        const c = await retrieveCart();
        setCart(c);
        setLoading(false);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const change = async (lineId: string, quantity: number) => {
        if (busyItem) return;
        setBusyItem(lineId);
        try {
            await updateLineItem(lineId, quantity);
            await load();
        } catch {
            /* la ligne reste affichée telle quelle */
        } finally {
            setBusyItem(null);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-16">
                <Loader2 className="animate-spin text-brand-blue" aria-hidden="true" />
            </div>
        );
    }

    const items = cart?.items ?? [];
    if (!items.length) {
        return (
            <div className="rounded-lg border border-gray-100 px-6 py-12 text-center dark:border-neutral-800">
                <ShoppingBag size={36} className="mx-auto mb-3 text-gray-300 dark:text-neutral-700" aria-hidden="true" />
                <p className="mb-4 text-gray-500 dark:text-gray-400">{b.cartEmpty}</p>
                <Link
                    href={`/${locale}/boutique`}
                    className="inline-block rounded-lg bg-brand-blue px-5 py-3 text-sm font-bold text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-[0.98]"
                >
                    {b.continueShopping}
                </Link>
            </div>
        );
    }

    const subtotal = cart?.item_subtotal ?? cart?.subtotal ?? null;
    const shipping = cart?.shipping_total ?? null;
    const total = cart?.total ?? null;
    const currency = cart?.currency_code || 'xaf';

    return (
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
            {/* Lignes */}
            <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
                {items.map((item) => {
                    const title = item.product_title || item.product?.title || item.title || '—';
                    const variant = item.variant_title || item.variant?.title || '';
                    const image = item.thumbnail || item.product?.thumbnail || item.product?.images?.[0]?.url || '';
                    const busy = busyItem === item.id;
                    return (
                        <li key={item.id} className="flex gap-4 py-4">
                            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-sm bg-gray-50 dark:bg-neutral-800">
                                {image ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={image} alt={title} className="h-full w-full object-cover" />
                                ) : null}
                            </div>
                            <div className="min-w-0 flex-1">
                                <Link
                                    href={item.product?.handle ? `/${locale}/boutique/${item.product.handle}` : `/${locale}/boutique`}
                                    className="font-condensed text-base font-bold leading-snug text-gray-900 hover:text-brand-blue dark:text-gray-100 dark:hover:text-blue-400"
                                >
                                    {title}
                                </Link>
                                {variant && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{variant}</p>}
                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                    <div className="flex items-center rounded-md border border-gray-200 dark:border-neutral-700">
                                        <button
                                            type="button"
                                            onClick={() => change(item.id, item.quantity - 1)}
                                            disabled={busy}
                                            aria-label={b.remove}
                                            className="px-2 py-1 text-gray-500 hover:text-brand-blue dark:text-gray-400"
                                        >
                                            {item.quantity <= 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                                        </button>
                                        <span className="min-w-6 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                                        <button
                                            type="button"
                                            onClick={() => change(item.id, item.quantity + 1)}
                                            disabled={busy}
                                            aria-label="+"
                                            className="px-2 py-1 text-gray-500 hover:text-brand-blue dark:text-gray-400"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                    {busy && <Loader2 size={14} className="animate-spin text-gray-400" aria-hidden="true" />}
                                </div>
                            </div>
                            <div className="shrink-0 text-right">
                                <div className="font-condensed text-base font-bold text-gray-900 dark:text-gray-100">
                                    {formatXAF(item.total ?? null, locale)}
                                </div>
                                {item.quantity > 1 && item.unit_price != null && (
                                    <div className="text-xs text-gray-400">
                                        {formatXAF(item.unit_price, locale)} × {item.quantity}
                                    </div>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>

            {/* Totaux */}
            <aside className="h-fit rounded-lg border border-gray-100 p-5 dark:border-neutral-800">
                <h2 className="mb-4 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100">
                    {b.orderSummary}
                </h2>
                <dl className="space-y-2 text-sm">
                    {subtotal != null && (
                        <div className="flex justify-between">
                            <dt className="text-gray-500 dark:text-gray-400">{b.subtotal}</dt>
                            <dd className="font-medium">{formatXAF(subtotal, locale)}</dd>
                        </div>
                    )}
                    {shipping != null && shipping > 0 && (
                        <div className="flex justify-between">
                            <dt className="text-gray-500 dark:text-gray-400">{b.shipping}</dt>
                            <dd className="font-medium">{formatXAF(shipping, locale)}</dd>
                        </div>
                    )}
                    <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-bold dark:border-neutral-800">
                        <dt>{b.total}</dt>
                        <dd>{formatXAF(total, locale) || `${total ?? ''} ${currency.toUpperCase()}`}</dd>
                    </div>
                </dl>
                <Link
                    href={`/${locale}/boutique/commande`}
                    className="mt-5 block w-full rounded-lg bg-brand-blue px-4 py-3 text-center text-sm font-bold text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-[0.98]"
                >
                    {b.checkout}
                </Link>
                <Link
                    href={`/${locale}/boutique`}
                    className="mt-3 block text-center text-sm font-medium text-brand-blue hover:underline dark:text-blue-400"
                >
                    {b.continueShopping}
                </Link>
            </aside>
        </div>
    );
};
