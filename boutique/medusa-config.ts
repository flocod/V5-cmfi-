import { defineConfig, loadEnv } from '@medusajs/framework/utils';

loadEnv(process.env.NODE_ENV || 'development', process.cwd());

module.exports = defineConfig({
    projectConfig: {
        databaseUrl: process.env.DATABASE_URL,
        redisUrl: process.env.REDIS_URL,
        http: {
            storeCors: process.env.STORE_CORS!,
            adminCors: process.env.ADMIN_CORS!,
            authCors: process.env.AUTH_CORS!,
            jwtSecret: process.env.JWT_SECRET || 'supersecret',
            cookieSecret: process.env.COOKIE_SECRET || 'supersecret',
        },
    },
    admin: {
        backendUrl: process.env.MEDUSA_BACKEND_URL,
    },
    modules: [
        {
            resolve: '@medusajs/medusa/cache-redis',
            options: { redisUrl: process.env.REDIS_URL },
        },
        {
            resolve: '@medusajs/medusa/event-bus-redis',
            options: { redisUrl: process.env.REDIS_URL },
        },
        {
            resolve: '@medusajs/medusa/workflow-engine-redis',
            options: { redis: { redisUrl: process.env.REDIS_URL } },
        },
        {
            resolve: '@medusajs/medusa/locking',
            options: {
                providers: [
                    {
                        resolve: '@medusajs/medusa/locking-redis',
                        id: 'locking-redis',
                        is_default: true,
                        options: { redisUrl: process.env.REDIS_URL },
                    },
                ],
            },
        },
        {
            resolve: '@medusajs/medusa/file',
            options: {
                providers: [
                    {
                        resolve: '@medusajs/medusa/file-local',
                        id: 'local',
                        options: {
                            upload_dir: process.env.MEDUSA_UPLOAD_DIR || '/app/static',
                            backend_url:
                                process.env.MEDUSA_FILE_BACKEND_URL || 'https://boutique.cmfidouala.com/static',
                        },
                    },
                ],
            },
        },
        {
            resolve: '@medusajs/medusa/payment',
            options: {
                providers: [
                    {
                        resolve: './src/modules/dikalo',
                        id: 'dikalo',
                        options: {
                            apiKey: process.env.DIKALO_API_KEY,
                            businessId: process.env.DIKALO_BUSINESS_ID,
                            baseUrl: process.env.DIKALO_API_URL || 'https://www.dklo.co',
                            webhookUrl:
                                process.env.DIKALO_WEBHOOK_URL ||
                                'https://boutique.cmfidouala.com/hooks/payment/dikalo_dikalo',
                            storeReturnUrl: process.env.STORE_RETURN_URL || 'https://cmfidouala.com/fr/boutique',
                        },
                    },
                ],
            },
        },
    ],
});
