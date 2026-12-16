import mysql from 'mysql2/promise';
import { createHash } from 'crypto';

/**
 * Traduction automatique fr → en via LibreTranslate (auto-hébergé sur le VPS par défaut).
 * - LibreTranslate : API POST /translate (texte ou HTML, balises préservées).
 * - Cache MySQL (table `translations`) : chaque texte n'est traduit qu'une fois ;
 *   une modification du texte source change l'empreinte → nouvelle traduction.
 * - Repli silencieux sur le texte d'origine si le service est indisponible.
 */
const LT_URL = (process.env.LIBRETRANSLATE_URL ?? 'http://127.0.0.1:5001').replace(/\/+$/, '');
const LT_KEY = process.env.LIBRETRANSLATE_API_KEY ?? '';

export type TranslateTarget = 'en' | 'fr';
export type TranslateFormat = 'text' | 'html';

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
                `CREATE TABLE IF NOT EXISTS translations (
                    hash CHAR(64) NOT NULL PRIMARY KEY,
                    target VARCHAR(8) NOT NULL,
                    translated LONGTEXT NOT NULL,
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

function keyFor(text: string, target: string, format: string, source = 'fr'): string {
    // Le cache existant est indexé par `${target}|${format}|${text}` (source fr) : on le conserve.
    const scope = source === 'fr' ? target : `${source}>${target}`;
    return createHash('sha256').update(`${scope}|${format}|${text}`).digest('hex');
}

async function translateCore(
    text: string,
    target: TranslateTarget,
    format: TranslateFormat,
    source: TranslateTarget = 'fr',
): Promise<string | null> {
    if (!text || !text.trim() || source === target) return text;

    const p = getPool();
    const hash = keyFor(text, target, format, source);

    if (p) {
        try {
            await ensureTable(p);
            const [rows] = await p.query('SELECT translated FROM translations WHERE hash = ? LIMIT 1', [hash]);
            const row = (rows as Array<{ translated: string }>)[0];
            if (row && typeof row.translated === 'string') return row.translated;
        } catch {
            /* cache indisponible : on continue vers LibreTranslate */
        }
    }

    try {
        const body: Record<string, unknown> = { q: text, source, target, format };
        if (LT_KEY) body.api_key = LT_KEY;
        const res = await fetch(`${LT_URL}/translate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(45000),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { translatedText?: string };
        const translated = typeof data.translatedText === 'string' ? data.translatedText : '';
        if (!translated) return null;

        if (p) {
            try {
                await p.execute(
                    'INSERT INTO translations (hash, target, translated) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE translated = VALUES(translated)',
                    [hash, target, translated],
                );
            } catch {
                /* écriture cache best-effort */
            }
        }
        return translated;
    } catch {
        return null; // service indisponible
    }
}

export async function translateText(
    text: string,
    target: TranslateTarget = 'en',
    format: TranslateFormat = 'text',
    source: TranslateTarget = 'fr',
): Promise<string> {
    return (await translateCore(text, target, format, source)) ?? text;
}

/** Variante stricte : renvoie null si la traduction échoue (au lieu du texte source). */
export async function translateTextStrict(
    text: string,
    target: TranslateTarget = 'en',
    format: TranslateFormat = 'text',
    source: TranslateTarget = 'fr',
): Promise<string | null> {
    return translateCore(text, target, format, source);
}

/** Traduit plusieurs textes avec une concurrence limitée (LibreTranslate aime la modération). */
export async function translateMany(
    texts: string[],
    target: TranslateTarget = 'en',
    format: TranslateFormat = 'text',
): Promise<string[]> {
    const out: string[] = new Array(texts.length);
    if (texts.length === 0) return out;
    let cursor = 0;
    const concurrency = Math.min(3, texts.length);
    const worker = async () => {
        for (;;) {
            const i = cursor;
            cursor += 1;
            if (i >= texts.length) return;
            out[i] = await translateText(texts[i], target, format);
        }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    return out;
}
