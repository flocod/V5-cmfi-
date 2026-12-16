/**
 * Client Medusa (boutique) — Store API de boutique.cmfidouala.com.
 * Utilisé côté client (panier/commande) et côté serveur (catalogue, fiche produit).
 */
import Medusa from '@medusajs/js-sdk';

export const MEDUSA_BACKEND_URL = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || 'https://boutique.cmfidouala.com';
export const MEDUSA_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || '';

export const sdk = new Medusa({
    baseUrl: MEDUSA_BACKEND_URL,
    debug: false,
    publishableKey: MEDUSA_PUBLISHABLE_KEY,
});

/** Formate un montant XAF (entier, sans décimales) : « 2 000 FCFA ». */
export function formatXAF(amount: number | null | undefined, locale: 'fr' | 'en' = 'fr'): string {
    if (amount == null || !Number.isFinite(Number(amount))) return '';
    return new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'fr-FR', {
        style: 'currency',
        currency: 'XAF',
        maximumFractionDigits: 0,
    }).format(Number(amount));
}

// --- Types allégés des réponses Store API ---

export interface BoutiqueVariant {
    id: string;
    title?: string | null;
    sku?: string | null;
    options?: Array<{ id?: string; value?: string; option_id?: string }>;
    calculated_price?: {
        calculated_amount?: number | null;
        original_amount?: number | null;
        currency_code?: string;
    } | null;
}

export interface BoutiqueProduct {
    id: string;
    handle: string;
    title: string;
    subtitle?: string | null;
    description?: string | null;
    thumbnail?: string | null;
    status?: string;
    images?: Array<{ id?: string; url: string }>;
    options?: Array<{ id?: string; title: string; values?: Array<{ id?: string; value: string }> }>;
    variants?: BoutiqueVariant[];
}

/** Prix affiché d'un produit : plus petit montant calculé parmi ses variantes. */
export function productPrice(product: BoutiqueProduct): number | null {
    const amounts = (product.variants ?? [])
        .map((v) => v.calculated_price?.calculated_amount)
        .filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
    if (!amounts.length) return null;
    return Math.min(...amounts);
}

/** Champs Store API demandés pour les listes et fiches produits (prix calculés en XAF). */
export const PRODUCT_FIELDS =
    '*variants.calculated_price,*variants.options,*options,*images,*variants.images';

let regionIdPromise: Promise<string> | null = null;

/** Région boutique (Cameroun — XAF) ; contexte de prix obligatoire pour /store/products. */
export function getRegionId(): Promise<string> {
    if (!regionIdPromise) {
        regionIdPromise = sdk.store.region
            .list({ limit: 1 })
            .then(({ regions }) => {
                const region = regions?.[0];
                if (!region) throw new Error('Aucune région configurée dans la boutique.');
                return region.id;
            })
            .catch((e) => {
                regionIdPromise = null;
                throw e;
            });
    }
    return regionIdPromise;
}
