"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, Loader2 } from 'lucide-react';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

type Status = 'loading' | 'unsupported' | 'denied' | 'off' | 'on';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
    return out;
}

/**
 * Cloche « notifications » : abonne/désabonne l'appareil au Web Push.
 * Si la permission est déjà accordée (visiteurs de l'ancien site PWA),
 * l'abonnement est repris silencieusement au chargement.
 */
export const PushBell: React.FC<{ locale: Locale }> = ({ locale }) => {
    const dict = getDictionary(locale);
    const t = dict.push;
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';
    const [status, setStatus] = useState<Status>('loading');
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
        (async () => {
            if (
                typeof navigator === 'undefined' ||
                !('serviceWorker' in navigator) ||
                !('PushManager' in window) ||
                typeof Notification === 'undefined' ||
                !publicKey
            ) {
                if (!cancelled) setStatus('unsupported');
                return;
            }
            if (Notification.permission === 'denied') {
                if (!cancelled) setStatus('denied');
                return;
            }
            try {
                const reg = await navigator.serviceWorker.ready;
                let sub = await reg.pushManager.getSubscription();
                if (Notification.permission === 'granted' && !sub) {
                    // Permission déjà accordée (ex. ancien site PWA) : ré-abonnement silencieux
                    try {
                        sub = await subscribe();
                    } catch {
                        /* silencieux */
                    }
                }
                if (!cancelled) setStatus(sub ? 'on' : 'off');
            } catch {
                if (!cancelled) setStatus('off');
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [subscribe]);

    const toggle = async () => {
        if (busy) return;
        setBusy(true);
        try {
            if (status === 'on') {
                const reg = await navigator.serviceWorker.ready;
                const sub = await reg.pushManager.getSubscription();
                if (sub) {
                    await fetch('/api/push/unsubscribe', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ endpoint: sub.endpoint }),
                    }).catch(() => {});
                    await sub.unsubscribe().catch(() => {});
                }
                setStatus('off');
            } else {
                if (Notification.permission === 'denied') {
                    setStatus('denied');
                    return;
                }
                if (Notification.permission === 'default') {
                    const permission = await Notification.requestPermission();
                    if (permission !== 'granted') {
                        setStatus(permission === 'denied' ? 'denied' : 'off');
                        return;
                    }
                }
                await subscribe();
                setStatus('on');
            }
        } catch {
            /* état inchangé */
        } finally {
            setBusy(false);
        }
    };

    if (status === 'loading' || status === 'unsupported') return null;

    const label = status === 'on' ? t.on : status === 'denied' ? t.denied : t.off;

    return (
        <button
            type="button"
            onClick={toggle}
            disabled={busy}
            aria-pressed={status === 'on'}
            aria-label={label}
            title={label}
            className={`relative flex hover:text-accent dark:hover:text-blue-400 items-center justify-center cursor-pointer ${
                status === 'on' ? 'text-accent dark:text-blue-400' : ''
            }`}
        >
            {busy ? (
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
            ) : status === 'on' ? (
                <BellRing size={18} aria-hidden="true" />
            ) : status === 'denied' ? (
                <BellOff size={18} aria-hidden="true" />
            ) : (
                <Bell size={18} aria-hidden="true" />
            )}
        </button>
    );
};
