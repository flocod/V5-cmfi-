"use client";

import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

/** `false` au rendu serveur, `true` côté client (évite les écarts d'hydratation avec localStorage). */
export function useMounted(): boolean {
    return useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false,
    );
}
