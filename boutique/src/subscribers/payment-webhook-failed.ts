import type { SubscriberArgs, SubscriberConfig } from '@medusajs/framework';
import { ContainerRegistrationKeys } from '@medusajs/framework/utils';

/** Journalise les webhooks de paiement (Dikalo) dont le traitement a échoué. */
export default async function paymentWebhookFailedHandler({
    event,
    container,
}: SubscriberArgs<{ provider?: string; error?: { message?: string } }>) {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    logger.warn(
        `[paiement] webhook ${event.data?.provider ?? '?'} en échec : ${event.data?.error?.message ?? 'erreur inconnue'}`,
    );
}

export const config: SubscriberConfig = {
    event: 'payment.webhook_failed',
};
