import { NextResponse } from 'next/server';
import mysql from 'mysql2/promise';

export const dynamic = 'force-dynamic';

/** Route temporaire : exporte les compteurs de vues (migration de la base Hostinger vers le VPS). */
export async function GET() {
    const rawHost = process.env.DB_HOST ?? '127.0.0.1';
    const host = rawHost === 'localhost' ? '127.0.0.1' : rawHost;
    try {
        const conn = await mysql.createConnection({
            host,
            port: Number(process.env.DB_PORT ?? 3306),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            connectTimeout: 5000,
        });
        const [rows] = await conn.query('SELECT slug, views FROM post_views ORDER BY slug');
        await conn.end();
        return NextResponse.json({ rows });
    } catch (e: unknown) {
        const err = e as { code?: string };
        return NextResponse.json({ rows: [], error: err?.code ?? 'error' }, { status: 500 });
    }
}
