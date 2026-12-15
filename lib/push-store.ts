import mysql from 'mysql2/promise';
import { createHash } from 'crypto';

/**
 * Stockage des abonnements Web Push (table `push_subscriptions`),
 * dans la même base MySQL que le compteur de vues (DB_* en variables d'env).
 */
export interface PushSubscriptionRecord {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    expirationTime?: number | null;
}

let pool: mysql.Pool | null = null;
let tableReady: Promise<void> | null = null;

function getPool(): mysql.Pool | null {
    if (pool) return pool;
    const database = process.env.DB_NAME;
    const user = process.env.DB_USER;
    if (!database || !user) return null;
    const rawHost = process.env.DB_HOST ?? '127.0.0.1';
    const host = rawHost === 'localhost' ? '127.0.0.1' : rawHost;
    pool = mysql.createPool({
        host,
        port: Number(process.env.DB_PORT ?? 3306),
        user,
        password: process.env.DB_PASSWORD,
        database,
        waitForConnections: true,
        connectionLimit: 4,
    });
    return pool;
}

async function ensureTable(p: mysql.Pool): Promise<void> {
    if (!tableReady) {
        tableReady = p
            .execute(
                `CREATE TABLE IF NOT EXISTS push_subscriptions (
                    endpoint_hash CHAR(64) NOT NULL PRIMARY KEY,
                    subscription JSON NOT NULL,
                    user_agent VARCHAR(255) NULL,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
            )
            .then(() => undefined)
            .catch((e) => {
                tableReady = null;
                throw e;
            });
    }
    return tableReady;
}

function hashEndpoint(endpoint: string): string {
    return createHash('sha256').update(endpoint).digest('hex');
}

export function isValidSubscription(value: unknown): value is PushSubscriptionRecord {
    const sub = value as PushSubscriptionRecord | null;
    return Boolean(
        sub &&
            typeof sub.endpoint === 'string' &&
            sub.endpoint.length > 10 &&
            sub.keys &&
            typeof sub.keys.p256dh === 'string' &&
            typeof sub.keys.auth === 'string',
    );
}

export async function saveSubscription(sub: PushSubscriptionRecord, userAgent?: string): Promise<void> {
    const p = getPool();
    if (!p) throw new Error('db-unavailable');
    await ensureTable(p);
    const record = {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
        expirationTime: sub.expirationTime ?? null,
    };
    await p.execute(
        `INSERT INTO push_subscriptions (endpoint_hash, subscription, user_agent)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE subscription = VALUES(subscription), user_agent = VALUES(user_agent)`,
        [hashEndpoint(sub.endpoint), JSON.stringify(record), (userAgent ?? '').slice(0, 255) || null],
    );
}

export async function removeSubscription(endpoint: string): Promise<void> {
    const p = getPool();
    if (!p) return;
    await ensureTable(p);
    await p.execute('DELETE FROM push_subscriptions WHERE endpoint_hash = ?', [hashEndpoint(endpoint)]);
}

export async function listSubscriptions(): Promise<PushSubscriptionRecord[]> {
    const p = getPool();
    if (!p) return [];
    await ensureTable(p);
    const [rows] = await p.query('SELECT subscription FROM push_subscriptions');
    const result: PushSubscriptionRecord[] = [];
    for (const row of rows as Array<{ subscription: unknown }>) {
        try {
            const sub = typeof row.subscription === 'string' ? JSON.parse(row.subscription) : row.subscription;
            if (isValidSubscription(sub)) result.push(sub);
        } catch {
            /* entrée illisible : ignorée */
        }
    }
    return result;
}

export async function countSubscriptions(): Promise<number> {
    const p = getPool();
    if (!p) return 0;
    try {
        await ensureTable(p);
        const [rows] = await p.query('SELECT COUNT(*) AS n FROM push_subscriptions');
        return Number((rows as Array<{ n: number }>)[0]?.n ?? 0);
    } catch {
        return 0;
    }
}
