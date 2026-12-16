import {
    AbstractPaymentProvider,
    BigNumber,
    MedusaError,
    PaymentActions,
    PaymentSessionStatus,
} from '@medusajs/framework/utils';
import type {
    AuthorizePaymentInput,
    AuthorizePaymentOutput,
    CancelPaymentInput,
    CancelPaymentOutput,
    CapturePaymentInput,
    CapturePaymentOutput,
    DeletePaymentInput,
    DeletePaymentOutput,
    GetPaymentStatusInput,
    GetPaymentStatusOutput,
    InitiatePaymentInput,
    InitiatePaymentOutput,
    ProviderWebhookPayload,
    RefundPaymentInput,
    RefundPaymentOutput,
    RetrievePaymentInput,
    RetrievePaymentOutput,
    UpdatePaymentInput,
    UpdatePaymentOutput,
    WebhookActionResult,
} from '@medusajs/framework/types';

export interface DikaloOptions {
    apiKey: string;
    businessId: string;
    baseUrl?: string;
    webhookUrl: string;
    storeReturnUrl?: string;
}

interface DikaloSessionData {
    [key: string]: unknown;
    method?: 'mobile' | 'card';
    phone?: string;
    sessionId?: string;
    session_id?: string;
    productId?: string;
    ussdCode?: string | null;
    vendor?: string | null;
    transactionId?: string | null;
    cardLink?: string | null;
    dikaloStatus?: 'initiated' | 'authorized' | 'captured' | 'canceled' | 'failed';
    collectionId?: string | null;
    invoiceUrl?: string | null;
}

const PRODUCT_ID_PREFIX = 'cmfi_';

/**
 * Paiement Dikalo/Tara (même passerelle que les inscriptions aux camps) :
 *  - Mobile Money MTN/Orange : api/tara/mobilepay → code USSD à composer, webhook de confirmation ;
 *  - Carte bancaire : api/tara/paymentlinks → lien de paiement, webhook de confirmation.
 * Provider Medusa : `pp_dikalo_dikalo`, webhook sur /hooks/payment/dikalo_dikalo.
 */
class DikaloProviderService extends AbstractPaymentProvider<DikaloOptions> {
    static identifier = 'dikalo';

    protected readonly options_: DikaloOptions;
    /** Sessions payées reçues par webhook, en attendant l'autorisation Medusa (même processus). */
    private readonly confirmedSessions = new Map<string, { collectionId?: string; invoiceUrl?: string }>();

    constructor(cradle: Record<string, unknown>, options: DikaloOptions) {
        super(cradle, options);
        this.options_ = options;
    }

    static validateOptions(options: Record<string, unknown>): void {
        const opts = options as unknown as DikaloOptions;
        if (!opts?.apiKey) {
            throw new MedusaError(MedusaError.Types.INVALID_DATA, 'DIKALO_API_KEY manquante (options du provider dikalo).');
        }
        if (!opts?.businessId) {
            throw new MedusaError(MedusaError.Types.INVALID_DATA, 'DIKALO_BUSINESS_ID manquant (options du provider dikalo).');
        }
    }

    private get baseUrl(): string {
        return (this.options_.baseUrl || 'https://www.dklo.co').replace(/\/+$/, '');
    }

    private async postJson(path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
        const res = await fetch(`${this.baseUrl}${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(30000),
        });
        const text = await res.text();
        try {
            return text ? (JSON.parse(text) as Record<string, unknown>) : {};
        } catch {
            throw new MedusaError(
                MedusaError.Types.INVALID_DATA,
                `Réponse invalide du service de paiement (HTTP ${res.status}).`,
            );
        }
    }

    private normalizePhone(raw: unknown): string {
        const digits = String(raw ?? '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('00237')) return `237${digits.slice(5, 14)}`;
        if (digits.startsWith('237') && digits.length >= 12) return digits.slice(0, 12);
        if (digits.length === 9) return `237${digits}`;
        return digits;
    }

    async initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentOutput> {
        const data = (input.data || {}) as unknown as DikaloSessionData;
        const sessionId = typeof data.session_id === 'string' ? data.session_id : '';
        if (!sessionId) {
            throw new MedusaError(MedusaError.Types.INVALID_DATA, 'Session de paiement sans identifiant.');
        }
        const amount = Math.round(Number(new BigNumber(input.amount).numeric));
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new MedusaError(MedusaError.Types.INVALID_DATA, 'Montant de paiement invalide.');
        }

        const method: 'mobile' | 'card' = data.method === 'card' ? 'card' : 'mobile';
        const productId = `${PRODUCT_ID_PREFIX}${sessionId}`;
        const productName = 'Boutique CMFI Douala';

        if (method === 'card') {
            const result = await this.postJson('/api/tara/paymentlinks', {
                apiKey: this.options_.apiKey,
                businessId: this.options_.businessId,
                productId,
                productName: `${productName} — Commande`,
                productPrice: amount,
                productDescription: 'Achat sur la boutique en ligne de la CMFI Douala',
                productPictureUrl: 'https://cmfidouala.com/icons/icon-512.png',
                returnUrl: this.options_.storeReturnUrl || 'https://cmfidouala.com/fr/boutique',
                webHookUrl: this.options_.webhookUrl,
            });
            if (result.status !== 'SUCCESS' || !result.cardLink) {
                throw new MedusaError(
                    MedusaError.Types.INVALID_DATA,
                    `Paiement par carte indisponible : ${String(result.message || 'réponse invalide du service de paiement')}`,
                );
            }
            return {
                id: String(result.transactionId || productId),
                status: PaymentSessionStatus.PENDING,
                data: {
                    ...data,
                    method: 'card',
                    sessionId,
                    productId,
                    cardLink: String(result.cardLink),
                    transactionId: result.transactionId ? String(result.transactionId) : null,
                    dikaloStatus: 'initiated',
                },
            };
        }

        // Mobile Money (MTN / Orange)
        const phone = this.normalizePhone(data.phone);
        if (!/^237\d{9}$/.test(phone)) {
            throw new MedusaError(
                MedusaError.Types.INVALID_DATA,
                'Numéro Mobile Money invalide (exemple : 6XX XXX XXX).',
            );
        }
        const result = await this.postJson('/api/tara/mobilepay', {
            apiKey: this.options_.apiKey,
            businessId: this.options_.businessId,
            productId,
            productName: `${productName} — Commande`,
            network: '',
            productPrice: amount,
            phoneNumber: phone,
            webHookUrl: this.options_.webhookUrl,
        });
        if (result.status !== 'SUCCESS') {
            throw new MedusaError(
                MedusaError.Types.INVALID_DATA,
                `Paiement Mobile Money impossible : ${String(result.message || 'réponse invalide du service de paiement')}`,
            );
        }
        return {
            id: result.transactionId ? String(result.transactionId) : productId,
            status: PaymentSessionStatus.PENDING,
            data: {
                ...data,
                method: 'mobile',
                sessionId,
                productId,
                phone,
                ussdCode: result.ussdCode ? String(result.ussdCode) : null,
                vendor: result.vendor ? String(result.vendor) : null,
                transactionId: result.transactionId ? String(result.transactionId) : null,
                dikaloStatus: 'initiated',
            },
        };
    }

    async authorizePayment(input: AuthorizePaymentInput): Promise<AuthorizePaymentOutput> {
        const data = (input.data || {}) as unknown as DikaloSessionData;
        const sessionId = data.sessionId || data.session_id || input.context?.session_id || '';
        const confirmed = sessionId ? this.confirmedSessions.get(sessionId) : undefined;

        if (confirmed || data.dikaloStatus === 'authorized' || data.dikaloStatus === 'captured') {
            return {
                status: PaymentSessionStatus.AUTHORIZED,
                data: {
                    ...data,
                    dikaloStatus: 'authorized',
                    ...(confirmed?.collectionId ? { collectionId: confirmed.collectionId } : {}),
                    ...(confirmed?.invoiceUrl ? { invoiceUrl: confirmed.invoiceUrl } : {}),
                },
            };
        }
        // Paiement asynchrone (USSD / lien carte) : l'autorisation arrive par webhook
        return { status: PaymentSessionStatus.PENDING_AUTHORIZATION, data };
    }

    async capturePayment(input: CapturePaymentInput): Promise<CapturePaymentOutput> {
        const data = (input.data || {}) as unknown as DikaloSessionData;
        return { data: { ...data, dikaloStatus: 'captured' } };
    }

    async cancelPayment(input: CancelPaymentInput): Promise<CancelPaymentOutput> {
        const data = (input.data || {}) as unknown as DikaloSessionData;
        return { data: { ...data, dikaloStatus: 'canceled' } };
    }

    async deletePayment(input: DeletePaymentInput): Promise<DeletePaymentOutput> {
        return { data: input.data ?? {} };
    }

    async refundPayment(_input: RefundPaymentInput): Promise<RefundPaymentOutput> {
        throw new MedusaError(
            MedusaError.Types.NOT_ALLOWED,
            'Remboursement non pris en charge automatiquement : à effectuer depuis Dikalo.',
        );
    }

    async retrievePayment(input: RetrievePaymentInput): Promise<RetrievePaymentOutput> {
        return { data: input.data ?? {} };
    }

    async updatePayment(input: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
        return { data: input.data ?? {} };
    }

    async getPaymentStatus(input: GetPaymentStatusInput): Promise<GetPaymentStatusOutput> {
        const data = (input.data || {}) as unknown as DikaloSessionData;
        const map: Record<string, PaymentSessionStatus> = {
            captured: PaymentSessionStatus.CAPTURED,
            authorized: PaymentSessionStatus.AUTHORIZED,
            canceled: PaymentSessionStatus.CANCELED,
            failed: PaymentSessionStatus.ERROR,
        };
        return { status: map[String(data.dikaloStatus || '')] ?? PaymentSessionStatus.PENDING, data };
    }

    async getWebhookActionAndData(payload: ProviderWebhookPayload['payload']): Promise<WebhookActionResult> {
        const body = (payload?.data || {}) as Record<string, unknown>;
        const status = String(body.status ?? body.event ?? '').toUpperCase();
        const productId = String(body.productId ?? '');
        const sessionId = productId.startsWith(PRODUCT_ID_PREFIX) ? productId.slice(PRODUCT_ID_PREFIX.length) : '';
        const zero = new BigNumber(0);

        if (!sessionId) {
            return { action: PaymentActions.NOT_SUPPORTED, data: { session_id: '', amount: zero } };
        }
        if (status !== 'SUCCESS') {
            return { action: PaymentActions.NOT_SUPPORTED, data: { session_id: sessionId, amount: zero } };
        }

        this.confirmedSessions.set(sessionId, {
            collectionId: body.collectionId ? String(body.collectionId) : undefined,
            invoiceUrl: body.invoiceUrl ? String(body.invoiceUrl) : undefined,
        });

        return {
            action: PaymentActions.SUCCESSFUL,
            data: {
                session_id: sessionId,
                // non transmis → Medusa capture le montant total autorisé
                amount: undefined as unknown as BigNumber,
            },
        };
    }
}

export default DikaloProviderService;
