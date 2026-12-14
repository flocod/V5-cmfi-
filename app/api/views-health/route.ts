import { NextResponse } from 'next/server';
import mysql from 'mysql2/promise';

export const dynamic = 'force-dynamic';

/** Route de diagnostic temporaire du compteur de vues (aucun secret n'est renvoyé). */
export async function GET() {
    const base = {
        user: process.env.DB_USER,
        database: process.env.DB_NAME,
        port: Number(process.env.DB_PORT ?? 3306),
        password: process.env.DB_PASSWORD,
    };
    const attempts: Array<{ name: string; opts: mysql.ConnectionOptions }> = [
        { name: 'tcp-127.0.0.1', opts: { ...base, host: '127.0.0.1' } },
        { name: 'tcp-localhost', opts: { ...base, host: 'localhost' } },
        { name: 'tcp-::1', opts: { ...base, host: '::1' } },
        { name: 'socket-/var/run/mysqld/mysqld.sock', opts: { ...base, socketPath: '/var/run/mysqld/mysqld.sock' } },
        { name: 'socket-/tmp/mysql.sock', opts: { ...base, socketPath: '/tmp/mysql.sock' } },
        { name: 'socket-/var/lib/mysql/mysql.sock', opts: { ...base, socketPath: '/var/lib/mysql/mysql.sock' } },
    ];
    const results: Record<string, unknown> = {};
    for (const attempt of attempts) {
        try {
            const conn = await mysql.createConnection({ ...attempt.opts, connectTimeout: 4000 });
            await conn.execute(
                `CREATE TABLE IF NOT EXISTS post_views (
                    slug VARCHAR(191) NOT NULL PRIMARY KEY,
                    views BIGINT UNSIGNED NOT NULL DEFAULT 0,
                    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
            );
            const [rows] = await conn.query('SELECT COUNT(*) AS n FROM post_views');
            results[attempt.name] = { ok: true, rows: (rows as Array<{ n: number }>)[0] };
            await conn.end();
            return NextResponse.json({ success: attempt.name, results });
        } catch (e: unknown) {
            const err = e as { code?: string; errno?: number };
            results[attempt.name] = { ok: false, code: err?.code ?? String(e) };
        }
    }
    return NextResponse.json({ success: null, results });
}
