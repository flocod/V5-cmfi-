"use client";

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface CartPaymentInfo {
    method: 'mobile' | 'card';
    ussdCode?: string | null;
    vendor?: string | null;
    cardLink?: string | null;
    phone?: string | null;
}

interface CartState {
    cartId: string | null;
    /** Nombre total d'articles du panier (badge du header). */
    itemCount: number;
    /** Dernière commande passée (lien de suivi depuis la boutique). */
    lastOrderId: string | null;
    /** Instructions de paiement (USSD / lien carte) à afficher sur la confirmation. */
    paymentInfo: CartPaymentInfo | null;
    setCartId: (id: string | null) => void;
    setItemCount: (n: number) => void;
    setLastOrderId: (id: string | null) => void;
    setPaymentInfo: (info: CartPaymentInfo | null) => void;
}

export const useCartStore = create<CartState>()(
    persist(
        (set) => ({
            cartId: null,
            itemCount: 0,
            lastOrderId: null,
            paymentInfo: null,
            setCartId: (cartId) => set({ cartId }),
            setItemCount: (itemCount) => set({ itemCount }),
            setLastOrderId: (lastOrderId) => set({ lastOrderId }),
            setPaymentInfo: (paymentInfo) => set({ paymentInfo }),
        }),
        {
            name: 'cmfi-boutique-cart',
            storage: createJSONStorage(() => localStorage),
        },
    ),
);
