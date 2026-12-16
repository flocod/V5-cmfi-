"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Megaphone, Newspaper, X } from 'lucide-react';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
    return out;
}

/** Illustration : assemblée de l'église (photo). */
const PromptIllustration = () => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
        src="/images/push-prompt.jpg"
        alt=""
        aria-hidden="true"
        className="mt-1 aspect-[3/2] w-full rounded-xl object-cover"
    />
);

/**
 * Invitation aux notifications Web Push (style feuille plein écran).
 * - s'affiche à chaque ouverture du site tant que l'utilisateur n'a pas accepté ;
 * - après acceptation (permission accordée), ne s'affiche plus et l'abonnement est
 *   vérifié/rétabli silencieusement (utile pour les visiteurs de l'ancien site PWA).
 */
export const PushPrompt: React.FC<{ locale: Locale }> = ({ locale }) => {
    const dict = getDictionary(locale);
    const t = dict.push;
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);

    const subscribe = useCallback(async () => {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
            sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
            });
        }
        const res = await fetch('/api/push/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: sub.toJSON() }),
        });
        if (!res.ok) throw new Error('subscribe-failed');
        return sub;
    }, [publicKey]);

    useEffect(() => {
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        (async () => {
            if (
                typeof navigator === 'undefined' ||
                !('serviceWorker' in navigator) ||
                !('PushManager' in window) ||
                typeof Notification === 'undefined' ||
                !publicKey
            ) {
                return;
            }
            if (Notification.permission === 'denied') return; // bloqué dans le navigateur : rien à proposer

            if (Notification.permission === 'granted') {
                // Déjà accepté : pas de popup, on s'assure simplement que l'abonnement existe
                try {
                    await subscribe();
                } catch {
                    /* silencieux */
                }
                return;
            }

            // Pas encore accepté : proposer à chaque ouverture du site
            timer = setTimeout(() => {
                if (!cancelled) setOpen(true);
            }, 900);
        })();

        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
        };
    }, [subscribe]);

    // Fermeture avec Échap
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    const close = () => {
        if (!busy) setOpen(false);
    };

    const enable = async () => {
        if (busy) return;
        setBusy(true);
        try {
            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                await subscribe();
            }
            setOpen(false);
        } catch {
            setOpen(false);
        } finally {
            setBusy(false);
        }
    };

    if (!open) return null;

    const benefits = [
        { Icon: Newspaper, text: t.benefit1 },
        { Icon: Megaphone, text: t.benefit2 },
        { Icon: CalendarDays, text: t.benefit3 },
    ];

    return (
        <div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 cmfi-backdrop"
            role="presentation"
            onClick={close}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="push-prompt-title"
                onClick={(e) => e.stopPropagation()}
                className="relative w-full sm:max-w-md max-h-[94vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-neutral-900 shadow-2xl cmfi-sheet"
            >
                {/* Barre du haut : fermer (gauche) / Plus tard (droite) */}
                <div className="flex items-center justify-between px-5 pt-4">
                    <button
                        type="button"
                        onClick={close}
                        aria-label={t.later}
                        className="p-1 text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white transition duration-150 ease-snappy active:scale-90"
                    >
                        <X size={22} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={close}
                        className="text-sm font-medium text-brand-blue dark:text-blue-400 hover:underline transition-opacity duration-150 active:opacity-70"
                    >
                        {t.later}
                    </button>
                </div>

                <div className="px-6 pb-6 pt-1">
                    <PromptIllustration />

                    <h2
                        id="push-prompt-title"
                        className="mt-4 text-2xl md:text-3xl font-degular font-bold text-gray-900 dark:text-gray-100"
                    >
                        {t.title}
                    </h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-gray-600 dark:text-gray-300">{t.text}</p>

                    <p className="mt-5 font-bold text-gray-900 dark:text-gray-100">{t.listTitle}</p>
                    <ul className="mt-3 space-y-3">
                        {benefits.map(({ Icon, text }, index) => (
                            <li key={index} className="flex items-start gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 dark:bg-neutral-800 text-brand-blue dark:text-blue-400">
                                    <Icon size={18} aria-hidden="true" />
                                </span>
                                <span className="text-[15px] leading-snug text-gray-700 dark:text-gray-200">{text}</span>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-6 border-t border-gray-100 dark:border-neutral-800 pt-4">
                        <button
                            type="button"
                            onClick={enable}
                            disabled={busy}
                            className="w-full rounded-lg bg-brand-blue px-4 py-3.5 text-base font-bold text-white hover:bg-blue-800 transition-[background-color,transform] duration-200 ease-snappy active:scale-[0.98] disabled:opacity-60"
                        >
                            {t.enable}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
