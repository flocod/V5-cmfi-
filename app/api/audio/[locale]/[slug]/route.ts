import { NextRequest } from 'next/server';
import { createReadStream, promises as fs } from 'fs';
import { Readable } from 'stream';
import { getPostBySlug } from '@/lib/ghost';
import { localizePostForAudio } from '@/lib/localize';
import { isLocale } from '@/lib/i18n/config';
import {
    audioFilePath,
    audioHash,
    audioWaitBudgetMs,
    ensureAudio,
    isAudioConfigured,
    isNarratable,
    narrationText,
} from '@/lib/audio';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface RouteContext {
    params: Promise<{ locale: string; slug: string }>;
}

const AUDIO_HEADERS = {
    'Content-Type': 'audio/mpeg',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=3600',
};

function textResponse(body: string, status: number, extra: Record<string, string> = {}): Response {
    return new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...extra } });
}

async function handle(req: NextRequest, ctx: RouteContext, headOnly: boolean): Promise<Response> {
    const { locale: rawLocale, slug } = await ctx.params;
    if (!isLocale(rawLocale) || !/^[a-z0-9][a-z0-9-]{0,119}$/.test(slug)) {
        return textResponse('Not found', 404);
    }
    const locale = rawLocale;
    if (!isAudioConfigured(locale)) {
        return textResponse('Audio indisponible', 503);
    }

    const rawPost = await getPostBySlug(slug);
    if (!rawPost) return textResponse('Not found', 404);

    const post = await localizePostForAudio(rawPost, locale);
    if (!post) {
        return textResponse('Traduction indisponible', 503, { 'Retry-After': '30', 'Cache-Control': 'no-store' });
    }

    const text = narrationText(post);
    if (!isNarratable(text)) return textResponse('Not found', 404);

    const hash = audioHash(locale, text);
    const file = audioFilePath(locale, slug, hash);

    if (headOnly) {
        // HEAD : indique si le fichier existe, sans déclencher de génération
        try {
            const { size } = await fs.stat(file);
            return new Response(null, { status: 200, headers: { ...AUDIO_HEADERS, 'Content-Length': String(size) } });
        } catch {
            return new Response(null, { status: 404, headers: { 'Accept-Ranges': 'bytes' } });
        }
    }

    // Génération à la demande : la promesse continue en arrière-plan même si on répond 503 avant la fin
    const job = ensureAudio(locale, slug, text).then(
        (readyFile) => ({ kind: 'ok' as const, file: readyFile }),
        (error) => {
            console.error('[audio] échec génération', locale, slug, error instanceof Error ? error.message : error);
            return { kind: 'error' as const };
        },
    );
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ready = await Promise.race([
        job,
        new Promise<{ kind: 'timeout' }>((resolve) => {
            timer = setTimeout(() => resolve({ kind: 'timeout' }), audioWaitBudgetMs());
        }),
    ]);
    if (timer) clearTimeout(timer);

    if (ready.kind !== 'ok') {
        return textResponse('Audio en préparation', 503, { 'Retry-After': '20', 'Cache-Control': 'no-store' });
    }

    const { size } = await fs.stat(ready.file);
    const headers = new Headers(AUDIO_HEADERS);
    const range = req.headers.get('range');

    if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
        if (m) {
            let start = m[1] === '' ? NaN : parseInt(m[1], 10);
            let end = m[2] === '' ? NaN : parseInt(m[2], 10);
            if (Number.isNaN(start) && Number.isNaN(end)) {
                return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
            }
            if (Number.isNaN(start)) {
                // suffixe : bytes=-N (N derniers octets)
                start = Math.max(0, size - end);
                end = size - 1;
            } else if (Number.isNaN(end)) {
                end = size - 1;
            }
            if (start > end || start >= size) {
                return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
            }
            end = Math.min(end, size - 1);
            headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
            headers.set('Content-Length', String(end - start + 1));
            const stream = Readable.toWeb(createReadStream(ready.file, { start, end })) as unknown as ReadableStream;
            return new Response(stream, { status: 206, headers });
        }
    }

    headers.set('Content-Length', String(size));
    const stream = Readable.toWeb(createReadStream(ready.file)) as unknown as ReadableStream;
    return new Response(stream, { status: 200, headers });
}

export async function GET(req: NextRequest, ctx: RouteContext): Promise<Response> {
    return handle(req, ctx, false);
}

export async function HEAD(req: NextRequest, ctx: RouteContext): Promise<Response> {
    return handle(req, ctx, true);
}
