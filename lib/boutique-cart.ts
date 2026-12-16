"use client";

/**
 * Actions panier/commande (côté client) — Store API Medusa.
 * Le panier est identifié par `cartId` (zustand persisté), les prix sont en XAF.
 */
import { sdk, getRegionId } from '@/lib/medusa';
import { useCartStore, type CartPaymentInfo } from '@/app/store/useCartStore';

export interface BoutiqueLineItem {
    id: string;
    title?: string | null;
    product_title?: string | null;
    variant_title?: string | null;
    quantity: number;
    unit_price?: number | null;
    total?: number | null;
    subtotal?: number | null;
    thumbnail?: string | null;
    product?: {
        id?: string;
        handle?: string;
        title?: string;
        thumbnail?: string | null;
        images?: Array<{ url: string }>;
    } | null;
    variant?: { id?: string; title?: string | null } | null;
}

export interface BoutiqueShippingMethod {
    id: string;
    name?: string | null;
    amount?: number | null;
    shipping_option_id?: string | null;
}

export interface BoutiqueCart {
    id: string;
    email?: string | null;
    currency_code?: string;
    items?: BoutiqueLineItem[];
    shipping_methods?: BoutiqueShippingMethod[];
    subtotal?: number | null;
    item_subtotal?: number | null;
    shipping_total?: number | null;
    shipping_subtotal?: number | null;
    tax_total?: number | null;
    discount_total?: number | null;
    total?: number | null;
    region?: { id: string } | null;
    payment_collection?: {
        id?: string;
        amount?: number | null;
        payment_sessions?: Array<{ id: string; provider_id?: string; status?: string; data?: Record<string, unknown> }>;
    } | null;
}

export interface BoutiqueShippingOption {
    id: string;
    name?: string | null;
    amount?: number | null;
    type?: { label?: string; code?: string; description?: string } | null;
    data?: Record<string, unknown>;
}

export const CART_FIELDS =
    '*items,*items.variant,*items.product,*items.product.images,*items.thumbnail,*region,*shipping_methods,*payment_collection,*payment_collection.payment_sessions,+items.total,+shipping_methods.amount';

export function countItems(cart: { items?: Array<{ quantity?: number | null }> } | null | undefined): number {
    return (cart?.items ?? []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
}

async function createCart(): Promise<string> {
    const existing = useCartStore.getState().cartId;
    if (existing) return existing;
    const region_id = await getRegionId();
    const { cart } = await sdk.store.cart.create({ region_id });
    useCartStore.getState().setCartId(cart.id);
    return cart.id;
}

/** Relit le panier courant (réinitialise l'état s'il a expiré ou été finalisé côté serveur). */
export async function retrieveCart(): Promise<BoutiqueCart | null> {
    const { cartId } = useCartStore.getState();
    if (!cartId) return null;
    try {
        const { cart } = await sdk.store.cart.retrieve(cartId, { fields: CART_FIELDS });
        useCartStore.getState().setItemCount(countItems(cart as unknown as BoutiqueCart));
        return cart as unknown as BoutiqueCart;
    } catch {
        useCartStore.getState().setCartId(null);
        useCartStore.getState().setItemCount(0);
        return null;
    }
}

export async function addToCart(variantId: string, quantity = 1): Promise<BoutiqueCart> {
    const cartId = await createCart();
    const { cart } = await sdk.store.cart.createLineItem(cartId, { variant_id: variantId, quantity });
    useCartStore.getState().setItemCount(countItems(cart as unknown as BoutiqueCart));
    return cart as unknown as BoutiqueCart;
}

export async function updateLineItem(lineId: string, quantity: number): Promise<void> {
    const { cartId } = useCartStore.getState();
    if (!cartId) return;
    if (quantity <= 0) {
        await sdk.store.cart.deleteLineItem(cartId, lineId);
        await retrieveCart();
        return;
    }
    const { cart } = await sdk.store.cart.updateLineItem(cartId, lineId, { quantity });
    useCartStore.getState().setItemCount(countItems(cart as unknown as BoutiqueCart));
}

export async function listShippingOptions(cartId: string): Promise<BoutiqueShippingOption[]> {
    const res = await sdk.store.fulfillment.listCartOptions({ cart_id: cartId });
    return ((res as unknown as { shipping_options?: BoutiqueShippingOption[] }).shipping_options ?? []) as BoutiqueShippingOption[];
}

export interface CheckoutContact {
    email: string;
    first_name: string;
    last_name: string;
    phone: string;
    /** Adresse de livraison (Douala) ; pour le retrait, on met le point de retrait. */
    address?: string;
    city?: string;
    pickup: boolean;
}

/** Met à jour e-mail + adresses de livraison/facturation du panier. */
export async function updateCartContact(cartId: string, contact: CheckoutContact): Promise<void> {
    const address = contact.pickup
        ? {
              first_name: contact.first_name,
              last_name: contact.last_name,
              address_1: 'Église CMFI Douala, Ndogsimbi',
              city: 'Douala',
              country_code: 'cm',
              phone: contact.phone,
          }
        : {
              first_name: contact.first_name,
              last_name: contact.last_name,
              address_1: contact.address || '',
              city: contact.city || 'Douala',
              country_code: 'cm',
              phone: contact.phone,
          };
    await sdk.store.cart.update(cartId, {
        email: contact.email,
        shipping_address: address,
        billing_address: address,
    });
}

export async function addShippingMethod(cartId: string, optionId: string): Promise<BoutiqueCart> {
    const { cart } = await sdk.store.cart.addShippingMethod(cartId, { option_id: optionId });
    return cart as unknown as BoutiqueCart;
}

/**
 * Payment collection du panier, créée si besoin et réutilisée sinon
 * (sinon un nouvel essai après échec renvoie « Cart already has a payment collection »).
 */
async function ensurePaymentCollectionId(cart: BoutiqueCart): Promise<string> {
    if (cart.payment_collection?.id) return cart.payment_collection.id;
    try {
        const res = (await sdk.client.fetch('/store/payment-collections', {
            method: 'POST',
            body: { cart_id: cart.id },
        })) as { payment_collection?: { id?: string } };
        if (res?.payment_collection?.id) return res.payment_collection.id;
    } catch {
        /* une collection existe déjà pour ce panier : on la relit ci-dessous */
    }
    const { cart: fresh } = await sdk.store.cart.retrieve(cart.id, { fields: CART_FIELDS });
    const id = (fresh as unknown as BoutiqueCart)?.payment_collection?.id;
    if (!id) throw new Error('Impossible de préparer le paiement : collection de paiement introuvable.');
    return id;
}

/** Crée la session de paiement Dikalo (Mobile Money avec numéro, ou Carte) sur le panier. */
export async function initiateDikaloPayment(
    cart: BoutiqueCart,
    method: 'mobile' | 'card',
    phone?: string,
): Promise<CartPaymentInfo> {
    const paymentCollectionId = await ensurePaymentCollectionId(cart);
    const cartWithCollection = {
        ...cart,
        payment_collection: { ...(cart.payment_collection ?? {}), id: paymentCollectionId },
    };
    const { payment_collection } = await sdk.store.payment.initiatePaymentSession(
        cartWithCollection as unknown as Parameters<typeof sdk.store.payment.initiatePaymentSession>[0],
        {
            provider_id: 'pp_dikalo_dikalo',
            data: method === 'card' ? { method: 'card' } : { method: 'mobile', phone },
        },
    );
    const sessions = payment_collection?.payment_sessions ?? [];
    const session =
        sessions.find((s) => s.provider_id === 'pp_dikalo_dikalo') ?? sessions[sessions.length - 1];
    const data = (session?.data ?? {}) as Record<string, unknown>;
    const info: CartPaymentInfo = {
        method,
        ussdCode: typeof data.ussdCode === 'string' ? data.ussdCode : null,
        vendor: typeof data.vendor === 'string' ? data.vendor : null,
        cardLink: typeof data.cardLink === 'string' ? data.cardLink : null,
        phone: typeof data.phone === 'string' ? data.phone : phone ?? null,
    };
    useCartStore.getState().setPaymentInfo(info);
    return info;
}

export type CompleteCartResult =
    | { ok: true; orderId: string }
    | { ok: false; message: string };

/** Finalise le panier → crée la commande (paiement en attente, confirmé par webhook Dikalo). */
export async function completeCart(cartId: string): Promise<CompleteCartResult> {
    const res = await sdk.store.cart.complete(cartId);
    if (res.type === 'order' && res.order) {
        useCartStore.getState().setCartId(null);
        useCartStore.getState().setItemCount(0);
        useCartStore.getState().setLastOrderId(res.order.id);
        return { ok: true, orderId: res.order.id };
    }
    const message =
        res.type === 'cart' && res.error?.message ? res.error.message : 'La commande n’a pas pu être finalisée.';
    return { ok: false, message };
}
