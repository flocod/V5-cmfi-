"use client";

import { useEffect } from 'react';

/** Enregistre le service worker (PWA + notifications push). */
export function SWRegister() {
    useEffect(() => {
        if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register('/sw.js').catch(() => {
            /* PWA indisponible : le site reste pleinement fonctionnel */
        });
    }, []);
    return null;
}
