"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, CreditCard, Loader2 } from 'lucide-react';
import { sdk, formatXAF } from '@/lib/medusa';
import { useCartStore } from '@/app/store/useCartStore';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useMounted } from './useMounted';

interface OrderLite {
    id: string;
    display_id?: number | null;
    email?: string | null;
    total?: number | null;
    subtotal?: number | null;
    shipping_total?: number | null;
    payment_status?: string | null;
    items?: Array<{
        id: string;
        product_title?: string | null;
        variant_title?: string | null;
        title?: string | null;
        quantity: number;
        total?: number | null;
    }>;
    shipping_methods?: Array<{ id: string; name?: string | null; amount?: number | null }>;
}

const POLL_MS = 5000;
const MAX_POLLS = 144; // ~12 min

/** Confirmation de commande : résumé + instructions de paiement (USSD / lien carte) + suivi du statut. */
export const OrderConfirmation: React.FC<{ orderId: string; locale: Locale }> = ({ orderId, locale }) => {
    const dict = getDictionary(locale);
    const b = dict.boutique;
    const paymentInfo = useCartStore((s) => s.paymentInfo);
    const [order, setOrder] = useState<OrderLite | null>(null);
    const [loading, setLoading] = useState(true);
    const [missing, setMissing] = useState(false);
    const mounted = useMounted();

    const fetchOrder = useCallback(async (): Promise<OrderLite | null> => {
        try {
            const res = await sdk.store.order.retrieve(orderId, {
                fields: '*items,*shipping_methods',
            });
            return (res as unknown as { order?: OrderLite }).order ?? null;
        } catch {
            return null;
        }
    }, [orderId]);

    useEffect(() => {
        let stopped = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let attempts = 0;

        const tick = async () => {
            const o = await fetchOrder();
            if (stopped) return;
            attempts += 1;
            if (!o) {
                if (attempts >= 3) {
                    setMissing(true);
                    setLoading(false);
                } else {
                    timer = setTimeout(tick, POLL_MS);
                }
                return;
            }
            setOrder(o);
            setLoading(false);
            const paid = o.payment_status === 'captured';
            if (!paid && attempts < MAX_POLLS) {
                timer = setTimeout(tick, POLL_MS);
            }
        };
        tick();
        return () => {
            stopped = true;
            if (timer) clearTimeout(timer);
        };
    }, [fetchOrder]);

    if (loading) {
        return (
            <div className="flex justify-center py-16">
                <Loader2 className="animate-spin text-brand-blue" aria-hidden="true" />
            </div>
        );
    }

    if (missing || !order) {
        return (
            <div className="rounded-lg border border-gray-100 px-6 py-12 text-center dark:border-neutral-800">
                <p className="mb-4 text-gray-500 dark:text-gray-400">{b.errorGeneric}</p>
                <Link href={`/${locale}/boutique`} className="font-bold text-brand-blue hover:underline dark:text-blue-400">
                    ← {b.backToShop}
                </Link>
            </div>
        );
    }

    const paid = order.payment_status === 'captured';
    const orderNo = order.display_id ? `#${order.display_id}` : order.id;
    const info = mounted ? paymentInfo : null;

    return (
        <div className="mx-auto max-w-2xl">
            <div className="mb-8 text-center">
                <div
                    className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
                        paid ? 'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-400' : 'bg-blue-50 text-brand-blue dark:bg-neutral-800 dark:text-blue-400'
                    }`}
                >
                    {paid ? <CheckCircle2 size={30} aria-hidden="true" /> : <Clock size={30} aria-hidden="true" />}
                </div>
                <h1 className="font-degular text-2xl font-bold text-gray-900 md:text-3xl dark:text-gray-100">
                    {b.confirmationTitle}
                </h1>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {b.confirmationOrder} {orderNo}
                    {order.email ? ` — ${order.email}` : ''}
                </p>
                <p
                    className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                        paid
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                    }`}
                >
                    {paid ? b.confirmationPaid : b.confirmationPending}
                </p>
            </div>

            {!paid && info?.method === 'mobile' && info.ussdCode && (
                <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50/70 p-5 text-center dark:border-blue-900 dark:bg-neutral-900">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{b.confirmationInstructionMobile}</p>
                    <p className="mt-3 font-mono text-2xl font-bold tracking-wider text-brand-blue dark:text-blue-400">
                        {info.ussdCode}
                    </p>
                    {info.vendor && (
                        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">{info.vendor}</p>
                    )}
                    {info.phone && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{info.phone}</p>}
                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{b.confirmationUsdPending}</p>
                </div>
            )}

            {!paid && info?.method === 'card' && info.cardLink && (
                <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50/70 p-5 text-center dark:border-blue-900 dark:bg-neutral-900">
                    <a
                        href={info.cardLink}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 py-3 text-sm font-bold text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-[0.98]"
                    >
                        <CreditCard size={16} aria-hidden="true" />
                        {b.confirmationPayCard}
                    </a>
                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{b.confirmationUsdPending}</p>
                </div>
            )}

            {!paid && (
                <p className="mb-6 flex items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400" aria-live="polite">
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    {b.confirmationPending}
                </p>
            )}

            {/* Articles */}
            <div className="rounded-lg border border-gray-100 p-5 dark:border-neutral-800">
                <h2 className="mb-3 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100">{b.orderSummary}</h2>
                <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
                    {(order.items ?? []).map((item) => (
                        <li key={item.id} className="flex justify-between gap-3 py-2.5 text-sm">
                            <span className="text-gray-700 dark:text-gray-200">
                                {item.product_title || item.title}
                                {item.variant_title ? ` — ${item.variant_title}` : ''} × {item.quantity}
                            </span>
                            <span className="shrink-0 font-medium">{formatXAF(item.total ?? null, locale)}</span>
                        </li>
                    ))}
                </ul>
                <dl className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-sm dark:border-neutral-800">
                    {order.shipping_methods?.[0] && (
                        <div className="flex justify-between">
                            <dt className="text-gray-500 dark:text-gray-400">
                                {b.shipping} — {order.shipping_methods[0].name ?? ''}
                            </dt>
                            <dd className="font-medium">
                                {order.shipping_methods[0].amount != null && order.shipping_methods[0].amount > 0
                                    ? formatXAF(order.shipping_methods[0].amount, locale)
                                    : b.pickupFree}
                            </dd>
                        </div>
                    )}
                    <div className="flex justify-between text-base font-bold">
                        <dt>{b.total}</dt>
                        <dd>{formatXAF(order.total ?? null, locale)}</dd>
                    </div>
                </dl>
            </div>

            <div className="mt-6 text-center">
                <Link href={`/${locale}/boutique`} className="font-bold text-brand-blue hover:underline dark:text-blue-400">
                    ← {b.backToShop}
                </Link>
            </div>
        </div>
    );
};
