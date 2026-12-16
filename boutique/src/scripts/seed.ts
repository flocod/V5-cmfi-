/**
 * Seed de la boutique CMFI Douala (idempotent) :
 * région Cameroun (XAF), canal de vente + clé publishable, stock, livraison
 * (retrait Ndogsimbi 0 FCFA / livraison Douala 1 000 FCFA), providers de paiement,
 * produit d'exemple.
 *
 *   npx medusa exec ./src/scripts/seed.ts
 */
import { CreateInventoryLevelInput, ExecArgs } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, Modules, ProductStatus } from '@medusajs/framework/utils';
import { createWorkflow, transform, WorkflowResponse } from '@medusajs/framework/workflows-sdk';
import {
    createApiKeysWorkflow,
    createInventoryLevelsWorkflow,
    createProductsWorkflow,
    createRegionsWorkflow,
    createSalesChannelsWorkflow,
    createShippingOptionsWorkflow,
    createShippingProfilesWorkflow,
    createStockLocationsWorkflow,
    createTaxRegionsWorkflow,
    linkSalesChannelsToApiKeyWorkflow,
    linkSalesChannelsToStockLocationWorkflow,
    updateStoresStep,
    updateStoresWorkflow,
} from '@medusajs/medusa/core-flows';

const SALES_CHANNEL_NAME = 'Boutique CMFI Douala';
const REGION_NAME = 'Cameroun';
const STOCK_LOCATION_NAME = 'Boutique CMFI — Ndogsimbi';
const PAYMENT_PROVIDERS = ['pp_system_default', 'pp_dikalo_dikalo'];

const updateStoreCurrencies = createWorkflow(
    'update-store-currencies',
    (input: {
        supported_currencies: { currency_code: string; is_default?: boolean }[];
        store_id: string;
    }) => {
        const normalizedInput = transform({ input }, (data) => {
            return {
                selector: { id: data.input.store_id },
                update: {
                    supported_currencies: data.input.supported_currencies.map((currency) => {
                        return {
                            currency_code: currency.currency_code,
                            is_default: currency.is_default ?? false,
                        };
                    }),
                },
            };
        });
        const stores = updateStoresStep(normalizedInput);
        return new WorkflowResponse(stores);
    },
);

export default async function seedBoutique({ container }: ExecArgs) {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
    const link = container.resolve(ContainerRegistrationKeys.LINK);
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT);
    const salesChannelModuleService = container.resolve(Modules.SALES_CHANNEL);
    const storeModuleService = container.resolve(Modules.STORE);
    // Modules de lecture simples (typage minimal pour rester idempotent)
    const regionService = container.resolve(Modules.REGION) as unknown as {
        listRegions: (filters: Record<string, unknown>) => Promise<Array<{ id: string; name: string }>>;
    };
    const stockLocationService = container.resolve(Modules.STOCK_LOCATION) as unknown as {
        listStockLocations: (filters: Record<string, unknown>) => Promise<Array<{ id: string }>>;
    };

    const countries = ['cm'];

    logger.info('Seed boutique : canal de vente et devise…');
    const [store] = await storeModuleService.listStores();
    let defaultSalesChannel = await salesChannelModuleService.listSalesChannels({ name: SALES_CHANNEL_NAME });
    if (!defaultSalesChannel.length) {
        const { result } = await createSalesChannelsWorkflow(container).run({
            input: { salesChannelsData: [{ name: SALES_CHANNEL_NAME }] },
        });
        defaultSalesChannel = result;
    }

    await updateStoreCurrencies(container).run({
        input: {
            store_id: store.id,
            supported_currencies: [{ currency_code: 'xaf', is_default: true }],
        },
    });
    await updateStoresWorkflow(container).run({
        input: {
            selector: { id: store.id },
            update: { default_sales_channel_id: defaultSalesChannel[0].id },
        },
    });

    logger.info('Seed boutique : région Cameroun…');
    let region = (await regionService.listRegions({ name: REGION_NAME }))[0];
    if (!region) {
        const { result } = await createRegionsWorkflow(container).run({
            input: {
                regions: [
                    {
                        name: REGION_NAME,
                        currency_code: 'xaf',
                        countries,
                        payment_providers: PAYMENT_PROVIDERS,
                    },
                ],
            },
        });
        region = result[0] as { id: string; name: string };
    }

    logger.info('Seed boutique : zones de taxes…');
    const { data: existingTaxRegions } = await query.graph({
        entity: 'tax_region',
        fields: ['id'],
        filters: { country_code: countries },
    });
    if (!existingTaxRegions?.length) {
        await createTaxRegionsWorkflow(container).run({
            input: countries.map((country_code) => ({
                country_code,
                provider_id: 'tp_system',
            })),
        });
    }

    logger.info('Seed boutique : local de stock…');
    let stockLocation = (await stockLocationService.listStockLocations({ name: STOCK_LOCATION_NAME }))[0];
    if (!stockLocation) {
        const { result } = await createStockLocationsWorkflow(container).run({
            input: {
                locations: [
                    {
                        name: STOCK_LOCATION_NAME,
                        address: {
                            city: 'Douala',
                            country_code: 'CM',
                            address_1: 'Ndogsimbi',
                        },
                    },
                ],
            },
        });
        stockLocation = result[0];

        await updateStoresWorkflow(container).run({
            input: {
                selector: { id: store.id },
                update: { default_location_id: stockLocation.id },
            },
        });
        await link.create({
            [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
            [Modules.FULFILLMENT]: { fulfillment_provider_id: 'manual_manual' },
        });
    }

    logger.info('Seed boutique : profil, zone et options de livraison…');
    const shippingProfiles = await fulfillmentModuleService.listShippingProfiles({ type: 'default' });
    let shippingProfile = shippingProfiles.length ? shippingProfiles[0] : null;
    if (!shippingProfile) {
        const { result } = await createShippingProfilesWorkflow(container).run({
            input: { data: [{ name: 'Livraison boutique', type: 'default' }] },
        });
        shippingProfile = result[0];
    }

    let fulfillmentSet = (
        await fulfillmentModuleService.listFulfillmentSets({ name: 'Boutique CMFI — Douala' })
    )[0];
    if (!fulfillmentSet) {
        fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
            name: 'Boutique CMFI — Douala',
            type: 'shipping',
            service_zones: [
                {
                    name: 'Douala',
                    geo_zones: [{ country_code: 'cm', type: 'country' }],
                },
            ],
        });
        await link.create({
            [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
            [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
        });
    }

    const existingOptions = await query.graph({
        entity: 'shipping_option',
        fields: ['id'],
        filters: {},
    });
    if (!existingOptions?.data?.length) {
        const serviceZoneId = fulfillmentSet.service_zones[0].id;
        const rules = [
            { attribute: 'enabled_in_store', value: 'true', operator: 'eq' as const },
            { attribute: 'is_return', value: 'false', operator: 'eq' as const },
        ];
        await createShippingOptionsWorkflow(container).run({
            input: [
                {
                    name: "Retrait à l'église (Ndogsimbi)",
                    price_type: 'flat',
                    provider_id: 'manual_manual',
                    service_zone_id: serviceZoneId,
                    shipping_profile_id: shippingProfile.id,
                    type: {
                        label: 'Retrait',
                        description: "Retrait gratuit à l'église CMFI Douala, Ndogsimbi.",
                        code: 'pickup',
                    },
                    prices: [{ currency_code: 'xaf', amount: 0 }],
                    rules,
                },
                {
                    name: 'Livraison Douala',
                    price_type: 'flat',
                    provider_id: 'manual_manual',
                    service_zone_id: serviceZoneId,
                    shipping_profile_id: shippingProfile.id,
                    type: {
                        label: 'Livraison',
                        description: 'Livraison à domicile sur Douala.',
                        code: 'douala',
                    },
                    prices: [{ currency_code: 'xaf', amount: 1000 }],
                    rules,
                },
            ],
        });
    }

    await linkSalesChannelsToStockLocationWorkflow(container)
        .run({
            input: { id: stockLocation.id, add: [defaultSalesChannel[0].id] },
        })
        .catch(() => undefined);

    logger.info('Seed boutique : clé API publishable…');
    const { data: apiKeys } = await query.graph({
        entity: 'api_key',
        fields: ['id', 'title'],
        filters: { type: 'publishable' },
    });
    let publishableApiKey = apiKeys?.[0] as { id: string } | undefined;
    if (!publishableApiKey) {
        const {
            result: [created],
        } = await createApiKeysWorkflow(container).run({
            input: {
                api_keys: [{ title: 'Site cmfidouala.com', type: 'publishable', created_by: '' }],
            },
        });
        publishableApiKey = created as { id: string };
    }
    // Une clé publishable ne doit être liée qu'à UN SEUL canal de vente, sinon
    // POST /store/carts échoue (« Publishable API Key has multiple sales channels »).
    // Deux appels séparés : recréer un lien existant fait échouer tout le workflow.
    const allSalesChannels = await salesChannelModuleService.listSalesChannels({});
    const otherSalesChannelIds = (allSalesChannels ?? [])
        .map((sc) => sc.id)
        .filter((id) => id !== defaultSalesChannel[0].id);
    if (otherSalesChannelIds.length) {
        await linkSalesChannelsToApiKeyWorkflow(container)
            .run({
                input: { id: publishableApiKey.id, remove: otherSalesChannelIds },
            })
            .catch(() => undefined);
    }
    await linkSalesChannelsToApiKeyWorkflow(container)
        .run({
            input: { id: publishableApiKey.id, add: [defaultSalesChannel[0].id] },
        })
        .catch(() => undefined);

    logger.info("Seed boutique : produit d'exemple…");
    const { data: existingProducts } = await query.graph({
        entity: 'product',
        fields: ['id'],
        filters: { handle: 'la-vie-eternelle-livre' },
    });
    if (!existingProducts?.length) {
        await createProductsWorkflow(container).run({
            input: {
                products: [
                    {
                        title: 'La Vie Éternelle — livre (exemple)',
                        handle: 'la-vie-eternelle-livre',
                        description:
                            "Produit d'exemple pour valider la boutique. À modifier ou supprimer dans l'administration Medusa.",
                        status: ProductStatus.PUBLISHED,
                        shipping_profile_id: shippingProfile.id,
                        options: [{ title: 'Format', values: ['Broché'] }],
                        variants: [
                            {
                                title: 'Broché',
                                sku: 'LIVRE-VIE-ETERNELLE',
                                options: { Format: 'Broché' },
                                prices: [{ amount: 2000, currency_code: 'xaf' }],
                            },
                        ],
                        sales_channels: [{ id: defaultSalesChannel[0].id }],
                    },
                ],
            },
        });
    }

    logger.info('Seed boutique : niveaux de stock…');
    const { data: inventoryLevels } = await query.graph({ entity: 'inventory_level', fields: ['id'], filters: {} });
    if (!inventoryLevels?.length) {
        const { data: inventoryItems } = await query.graph({ entity: 'inventory_item', fields: ['id'], filters: {} });
        const levels: CreateInventoryLevelInput[] = (inventoryItems ?? []).map((item: { id: string }) => ({
            location_id: stockLocation.id,
            stocked_quantity: 1000000,
            inventory_item_id: item.id,
        }));
        if (levels.length) {
            await createInventoryLevelsWorkflow(container).run({ input: { inventory_levels: levels } });
        }
    }

    logger.info('Seed boutique terminé.');
}
