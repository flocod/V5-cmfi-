import { NextResponse } from 'next/server';
import mysql from 'mysql2/promise';

export const dynamic = 'force-dynamic';

/** Route de diagnostic temporaire du compteur de vues (aucun secret n'est renvoyé). */
export async function GET() {
    const info: Record<string, unknown> = {
        hasEnv: {
            DB_HOST: Boolean(process.env.DB_HOST),
            DB_PORT: Boolean(process.env.DB_PORT),
            DB_NAME: Boolean(process.env.DB_NAME),
            DB_USER: Boolean(process.env.DB_USER),
            DB_PASSWORD: Boolean(process.env.DB_PASSWORD),
        },
        dbHost: process.env.DB_HOST ?? null,
        dbPort: process.env.DB_PORT ?? null,
    };
    try {
        const rawHost = process.env.DB_HOST ?? '127.0.0.1';
        const host = rawHost === 'localhost' ? '127.0.0.1' : rawHost;
        const conn = await mysql.createConnection({
            host,
            port: Number(process.env.DB_PORT ?? 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            connectTimeout: 5000,
        });
        await conn.execute(
            `CREATE TABLE IF NOT EXISTS post_views (
                slug VARCHAR(191) NOT NULL PRIMARY KEY,
                views BIGINT UNSIGNED NOT NULL DEFAULT 0,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        );
        const [rows] = await conn.query('SELECT COUNT(*) AS n FROM post_views');
        info.ok = true;
        info.rows = (rows as Array<{ n: number }>)[0];
        await conn.end();
    } catch (e: unknown) {
        const err = e as { code?: string; message?: string };
        info.ok = false;
        info.errorCode = err?.code ?? null;
        info.errorMessage = String(err?.message ?? e).slice(0, 300);
    }
    return NextResponse.json(info);
}
