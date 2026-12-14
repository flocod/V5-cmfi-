import mysql from 'mysql2/promise';
import seed from './views-seed.json';

/**
 * Compteur de vues des articles (comme sur l'ancien site : colonne `affichage`).
 * Stockage : table MySQL `post_views` (base fournie par l'hébergement via DB_*).
 * Les compteurs historiques du site précédent sont dans views-seed.json.
 * En cas d'indisponibilité de la base, on retombe silencieusement sur l'historique.
 */
const SEED: Record<string, number> = seed as Record<string, number>;

let pool: mysql.Pool | null = null;
let tableReady: Promise<void> | null = null;

function getPool(): mysql.Pool | null {
    if (pool) return pool;
    const database = process.env.DB_NAME;
    const user = process.env.DB_USER;
    if (!database || !user) return null;
    // Côté Node, « localhost » peut résoudre en IPv6 (::1) : on force 127.0.0.1.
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
                `CREATE TABLE IF NOT EXISTS post_views (
                    slug VARCHAR(191) NOT NULL PRIMARY KEY,
                    views BIGINT UNSIGNED NOT NULL DEFAULT 0,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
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

/** Incrémente le compteur de vues d'un article et retourne le total. */
export async function incrementAndGetViews(slug: string): Promise<number> {
    const seedValue = SEED[slug] ?? 0;
    const p = getPool();
    if (!p) return seedValue;
    try {
        await ensureTable(p);
        await p.execute(
            'INSERT INTO post_views (slug, views) VALUES (?, ?) ON DUPLICATE KEY UPDATE views = views + 1',
            [slug, seedValue + 1],
        );
        const [rows] = await p.query('SELECT views FROM post_views WHERE slug = ? LIMIT 1', [slug]);
        const row = (rows as Array<{ views: number | string }>)[0];
        return row ? Number(row.views) : seedValue;
    } catch {
        return seedValue;
    }
}

/** Lecture du compteur sans incrément. */
export async function getViews(slug: string): Promise<number> {
    const seedValue = SEED[slug] ?? 0;
    const p = getPool();
    if (!p) return seedValue;
    try {
        await ensureTable(p);
        const [rows] = await p.query('SELECT views FROM post_views WHERE slug = ? LIMIT 1', [slug]);
        const row = (rows as Array<{ views: number | string }>)[0];
        return row ? Number(row.views) : seedValue;
    } catch {
        return seedValue;
    }
}
