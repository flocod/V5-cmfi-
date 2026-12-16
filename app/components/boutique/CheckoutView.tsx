"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import {
    addShippingMethod,
    completeCart,
    initiateDikaloPayment,
    listShippingOptions,
    retrieveCart,
    updateCartContact,
    type BoutiqueCart,
    type BoutiqueShippingOption,
} from '@/lib/boutique-cart';
import { formatXAF } from '@/lib/medusa';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

type Delivery = 'pickup' | 'delivery';
type PayMethod = 'mobile' | 'card';

const inputCls =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-gray-100 dark:focus-visible:ring-blue-400';
const labelCls = 'mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400';

/** Formulaire de commande invité : coordonnées, retrait/livraison, paiement Dikalo (MoMo ou carte). */
export const CheckoutView: React.FC<{ locale: Locale }> = ({ locale }) => {
    const dict = getDictionary(locale);
    const b = dict.boutique;
    const router = useRouter();

    const [cart, setCart] = useState<BoutiqueCart | null>(null);
    const [options, setOptions] = useState<BoutiqueShippingOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [shippingBusy, setShippingBusy] = useState(false);

    const [email, setEmail] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [phone, setPhone] = useState('');
    const [delivery, setDelivery] = useState<Delivery>('pickup');
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('Douala');
    const [method, setMethod] = useState<PayMethod>('mobile');
    const [mobilePhone, setMobilePhone] = useState('');

    useEffect(() => {
        (async () => {
            const c = await retrieveCart();
            setCart(c);
            if (c) {
                try {
                    setOptions(await listShippingOptions(c.id));
                } catch {
                    setOptions([]);
                }
            }
            setLoading(false);
        })();
    }, []);

    const pickupOption = useMemo(
        () => options.find((o) => /pickup|retrait/i.test(`${o.type?.code ?? ''} ${o.name ?? ''}`)),
        [options],
    );
    const deliveryOption = useMemo(() => options.find((o) => o.id !== pickupOption?.id), [options, pickupOption]);

    // Met à jour la méthode de livraison du panier quand le mode de réception change.
    useEffect(() => {
        if (!cart?.id) return;
        const option = delivery === 'pickup' ? pickupOption : deliveryOption;
        if (!option) return;
        if (cart.shipping_methods?.[0]?.shipping_option_id === option.id) return;
        let cancelled = false;
        (async () => {
            setShippingBusy(true);
            try {
                const updated = await addShippingMethod(cart.id, option.id);
                if (!cancelled) setCart(updated);
            } catch {
                /* le total sera recalculé à la validation */
            } finally {
                if (!cancelled) setShippingBusy(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [delivery, cart, pickupOption, deliveryOption]);

    const submit = useCallback(async () => {
        if (submitting || !cart?.id) return;
        setError('');
        if (!email.trim() || !firstName.trim() || !lastName.trim() || !phone.trim()) {
            setError(b.errorFields);
            return;
        }
        if (delivery === 'delivery' && !address.trim()) {
            setError(b.errorFields);
            return;
        }
        const digits = mobilePhone.replace(/\D/g, '');
        if (method === 'mobile' && !(digits.length === 9 || (digits.length === 12 && digits.startsWith('237')))) {
            setError(b.errorPhone);
            return;
        }

        setSubmitting(true);
        try {
            await updateCartContact(cart.id, {
                email: email.trim(),
                first_name: firstName.trim(),
                last_name: lastName.trim(),
                phone: phone.trim(),
                address: address.trim(),
                city: city.trim(),
                pickup: delivery === 'pickup',
            });
            let fresh = await retrieveCart();
            if (!fresh) throw new Error(b.errorGeneric);
            const option = delivery === 'pickup' ? pickupOption : deliveryOption;
            if (option && fresh.shipping_methods?.[0]?.shipping_option_id !== option.id) {
                await addShippingMethod(fresh.id, option.id);
                // Relit le panier : total + payment collection à jour après le changement de livraison.
                fresh = (await retrieveCart()) ?? fresh;
            }
            const info = await initiateDikaloPayment(fresh, method, method === 'mobile' ? mobilePhone.trim() : undefined);
            const res = await completeCart(fresh.id);
            if (!res.ok) {
                setError(res.message || b.errorGeneric);
                setSubmitting(false);
                return;
            }
            if (method === 'card' && info.cardLink) {
                window.location.href = info.cardLink;
                return;
            }
            router.push(`/${locale}/boutique/confirmation/${res.orderId}`);
        } catch (e) {
            const raw = e instanceof Error && e.message ? e.message : '';
            let msg = b.errorGeneric;
            try {
                // Les erreurs de l'API Medusa arrivent parfois en JSON dans le message.
                const parsed = JSON.parse(raw) as { message?: string };
                if (parsed?.message) msg = parsed.message;
            } catch {
                if (raw && raw.length < 200) msg = raw;
            }
            setError(msg);
            setSubmitting(false);
        }
    }, [
        submitting, cart, email, firstName, lastName, phone, delivery, address, city, method, mobilePhone,
        pickupOption, deliveryOption, locale, router, b,
    ]);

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
                <p className="mb-4 text-gray-500 dark:text-gray-400">{b.errorEmptyCart}</p>
                <Link
                    href={`/${locale}/boutique`}
                    className="inline-block rounded-lg bg-brand-blue px-5 py-3 text-sm font-bold text-white hover:bg-blue-800"
                >
                    {b.backToShop}
                </Link>
            </div>
        );
    }

    const subtotal = cart?.item_subtotal ?? cart?.subtotal ?? null;
    const shipping = cart?.shipping_total ?? null;
    const total = cart?.total ?? null;

    return (
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
            <div className="space-y-8">
                {/* Coordonnées */}
                <section>
                    <h2 className="mb-3 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100">
                        {b.checkoutTitle}
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <label className={labelCls} htmlFor="ck-email">{b.email} *</label>
                            <input id="ck-email" type="email" autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                        <div>
                            <label className={labelCls} htmlFor="ck-first">{b.firstName} *</label>
                            <input id="ck-first" autoComplete="given-name" className={inputCls} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                        </div>
                        <div>
                            <label className={labelCls} htmlFor="ck-last">{b.lastName} *</label>
                            <input id="ck-last" autoComplete="family-name" className={inputCls} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                        </div>
                        <div className="sm:col-span-2">
                            <label className={labelCls} htmlFor="ck-phone">{b.phone} *</label>
                            <input id="ck-phone" type="tel" autoComplete="tel" placeholder="6XX XXX XXX" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} required />
                        </div>
                    </div>
                </section>

                {/* Réception */}
                <section>
                    <h2 className="mb-3 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100">
                        {b.deliveryTitle}
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${delivery === 'pickup' ? 'border-brand-blue bg-blue-50/60 dark:border-blue-400 dark:bg-neutral-800' : 'border-gray-200 dark:border-neutral-700'}`}>
                            <input type="radio" name="delivery" checked={delivery === 'pickup'} onChange={() => setDelivery('pickup')} className="mt-1 accent-[#0154a1]" />
                            <span>
                                <span className="block text-sm font-bold text-gray-900 dark:text-gray-100">{b.pickup}</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-400">
                                    {b.pickupFree}
                                    {pickupOption?.amount != null && pickupOption.amount > 0 ? ` — ${formatXAF(pickupOption.amount, locale)}` : ''}
                                </span>
                            </span>
                        </label>
                        <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${delivery === 'delivery' ? 'border-brand-blue bg-blue-50/60 dark:border-blue-400 dark:bg-neutral-800' : 'border-gray-200 dark:border-neutral-700'}`}>
                            <input type="radio" name="delivery" checked={delivery === 'delivery'} onChange={() => setDelivery('delivery')} className="mt-1 accent-[#0154a1]" />
                            <span>
                                <span className="block text-sm font-bold text-gray-900 dark:text-gray-100">{b.delivery}</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-400">
                                    {deliveryOption?.amount != null ? formatXAF(deliveryOption.amount, locale) : ''}
                                </span>
                            </span>
                        </label>
                    </div>
                    {delivery === 'delivery' && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label className={labelCls} htmlFor="ck-address">{b.address} *</label>
                                <input id="ck-address" autoComplete="street-address" className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} required />
                            </div>
                            <div>
                                <label className={labelCls} htmlFor="ck-city">{b.city}</label>
                                <input id="ck-city" autoComplete="address-level2" className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} />
                            </div>
                        </div>
                    )}
                </section>

                {/* Paiement */}
                <section>
                    <h2 className="mb-3 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100">
                        {b.paymentTitle}
                    </h2>
                    <div className="grid gap-3">
                        <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${method === 'mobile' ? 'border-brand-blue bg-blue-50/60 dark:border-blue-400 dark:bg-neutral-800' : 'border-gray-200 dark:border-neutral-700'}`}>
                            <input type="radio" name="pay" checked={method === 'mobile'} onChange={() => setMethod('mobile')} className="mt-1 accent-[#0154a1]" />
                            <span className="flex-1">
                                <span className="block text-sm font-bold text-gray-900 dark:text-gray-100">{b.paymentMobile}</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-400">{b.paymentMobileHint}</span>
                                {method === 'mobile' && (
                                    <span className="mt-3 block">
                                        <label className={labelCls} htmlFor="ck-momo">{b.mobilePhone} *</label>
                                        <input
                                            id="ck-momo"
                                            type="tel"
                                            inputMode="tel"
                                            placeholder={b.mobilePhonePlaceholder}
                                            className={inputCls}
                                            value={mobilePhone}
                                            onChange={(e) => setMobilePhone(e.target.value)}
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    </span>
                                )}
                            </span>
                        </label>
                        <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${method === 'card' ? 'border-brand-blue bg-blue-50/60 dark:border-blue-400 dark:bg-neutral-800' : 'border-gray-200 dark:border-neutral-700'}`}>
                            <input type="radio" name="pay" checked={method === 'card'} onChange={() => setMethod('card')} className="mt-1 accent-[#0154a1]" />
                            <span>
                                <span className="block text-sm font-bold text-gray-900 dark:text-gray-100">{b.paymentCard}</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-400">{b.paymentCardHint}</span>
                            </span>
                        </label>
                    </div>
                </section>
            </div>

            {/* Récapitulatif */}
            <aside className="h-fit rounded-lg border border-gray-100 p-5 dark:border-neutral-800">
                <h2 className="mb-4 font-condensed text-lg font-bold text-gray-900 dark:text-gray-100">{b.orderSummary}</h2>
                <ul className="mb-4 space-y-2 text-sm">
                    {items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-3">
                            <span className="text-gray-600 dark:text-gray-300">
                                {item.product_title || item.product?.title || item.title} × {item.quantity}
                            </span>
                            <span className="shrink-0 font-medium">{formatXAF(item.total ?? null, locale)}</span>
                        </li>
                    ))}
                </ul>
                <dl className="space-y-2 text-sm">
                    {subtotal != null && (
                        <div className="flex justify-between">
                            <dt className="text-gray-500 dark:text-gray-400">{b.subtotal}</dt>
                            <dd className="font-medium">{formatXAF(subtotal, locale)}</dd>
                        </div>
                    )}
                    <div className="flex justify-between">
                        <dt className="text-gray-500 dark:text-gray-400">{b.shipping}</dt>
                        <dd className="font-medium">
                            {shippingBusy ? (
                                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                            ) : shipping != null && shipping > 0 ? (
                                formatXAF(shipping, locale)
                            ) : (
                                b.pickupFree
                            )}
                        </dd>
                    </div>
                    <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-bold dark:border-neutral-800">
                        <dt>{b.total}</dt>
                        <dd>{formatXAF(total, locale)}</dd>
                    </div>
                </dl>
                {error && (
                    <p role="alert" className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">
                        {error}
                    </p>
                )}
                <button
                    type="button"
                    onClick={submit}
                    disabled={submitting}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-3 text-sm font-bold text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-[0.98] disabled:opacity-60"
                >
                    {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                    {submitting ? b.paying : b.pay}
                </button>
                <Link href={`/${locale}/boutique/panier`} className="mt-3 block text-center text-sm font-medium text-brand-blue hover:underline dark:text-blue-400">
                    ← {b.cart}
                </Link>
            </aside>
        </div>
    );
};
