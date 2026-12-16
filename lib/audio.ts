/**
 * Audio « Écouter l'article » : synthèse vocale Piper côté serveur (CPU) + cache disque.
 * Utilisé par la route /api/audio/[locale]/[slug] et la page article (détection de disponibilité).
 */
import { createHash } from 'crypto';
import { spawn } from 'child_process';
import { promises as fs, existsSync } from 'fs';
import path from 'path';
import type { GhostPost } from './ghost';
import type { Locale } from './i18n/config';

/** Incrémenter si l'extraction du texte, la voix ou l'encodage changent (invalide le cache). */
const CACHE_VERSION = 'v1';
const MIN_TEXT_LENGTH = 60;

function audioDir(): string {
    return process.env.AUDIO_DIR || path.join(process.cwd(), 'audio');
}

function piperPython(): string {
    return process.env.PIPER_PYTHON || '/opt/piper/venv/bin/python';
}

function piperSynth(): string {
    return process.env.PIPER_SYNTH || path.join(process.cwd(), 'scripts', 'audio', 'piper_synth.py');
}

function voiceFor(locale: Locale): string {
    return locale === 'en'
        ? process.env.PIPER_VOICE_EN || '/opt/piper/voices/en_GB-cori-high.onnx'
        : process.env.PIPER_VOICE_FR || '/opt/piper/voices/fr_FR-siwis-medium.onnx';
}

/** Budget d'attente d'une requête audio avant de répondre 503 (doit rester sous le proxy nginx 120 s). */
export function audioWaitBudgetMs(): number {
    const value = Number(process.env.AUDIO_WAIT_MS ?? 80000);
    return Number.isFinite(value) && value > 0 ? value : 80000;
}

function audioGenTimeoutMs(): number {
    const value = Number(process.env.AUDIO_GEN_TIMEOUT_MS ?? 1800000);
    return Number.isFinite(value) && value > 0 ? value : 1800000;
}

// --- Texte de narration ---

const NAMED_ENTITIES: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    eacute: 'é',
    egrave: 'è',
    ecirc: 'ê',
    euml: 'ë',
    aacute: 'á',
    agrave: 'à',
    acirc: 'â',
    auml: 'ä',
    ccedil: 'ç',
    icirc: 'î',
    iacute: 'í',
    iuml: 'ï',
    ocirc: 'ô',
    oacute: 'ó',
    ouml: 'ö',
    ugrave: 'ù',
    ucirc: 'û',
    uacute: 'ú',
    uuml: 'ü',
    ydiaeresis: 'ÿ',
    oelig: 'œ',
    aelig: 'æ',
    laquo: '«',
    raquo: '»',
    lsquo: '‘',
    rsquo: '’',
    ldquo: '“',
    rdquo: '”',
    hellip: '…',
    ndash: '–',
    mdash: '—',
    deg: '°',
    euro: '€',
    times: '×',
    middot: '·',
    bull: '•',
};

function decodeEntities(value: string): string {
    return value.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, (match, name: string) => {
        if (name[0] === '#') {
            const hex = name[1] === 'x' || name[1] === 'X';
            const code = parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
            if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
                try {
                    return String.fromCodePoint(code);
                } catch {
                    return match;
                }
            }
            return match;
        }
        return NAMED_ENTITIES[name.toLowerCase()] ?? match;
    });
}

/** HTML Ghost → texte lisible à voix haute (sans images, légendes, iframes ni balises). */
export function htmlToSpeech(html: string): string {
    const stripped = html
        .replace(/<figure[\s\S]*?<\/figure>/gi, ' ')
        .replace(/<(iframe|video|audio|script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<\/(p|h[1-6]|li|blockquote|div|section|tr)>/gi, '. ')
        .replace(/<[^>]+>/g, ' ');
    return decodeEntities(stripped)
        .replace(/[   ]/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+([.,;:!?»])/g, '$1')
        .replace(/([.,;:!?])(?:\s*\.)+/g, '$1')
        .replace(/^[\s.,;:]+/, '')
        .trim();
}

/** Texte de narration d'un article : titre + corps (sans les extraits, souvent redondants). */
export function narrationText(post: Pick<GhostPost, 'title' | 'html'>): string {
    const title = decodeEntities(post.title || '').replace(/\s+/g, ' ').trim();
    const titleLine = title ? (/[.!?…]$/.test(title) ? title : `${title}.`) : '';
    return [titleLine, htmlToSpeech(post.html || '')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

export function isNarratable(text: string): boolean {
    return text.length >= MIN_TEXT_LENGTH;
}

// --- Cache ---

export function audioHash(locale: Locale, text: string): string {
    return createHash('sha256')
        .update(`${CACHE_VERSION}|${locale}|${path.basename(voiceFor(locale))}|${text}`)
        .digest('hex')
        .slice(0, 16);
}

export function audioFilePath(locale: Locale, slug: string, hash: string): string {
    return path.join(audioDir(), locale, `${slug}.${hash}.mp3`);
}

/** Piper est-il installé/configuré pour cette langue ? (sinon le lecteur n'est pas affiché) */
export function isAudioConfigured(locale: Locale): boolean {
    return existsSync(piperPython()) && existsSync(piperSynth()) && existsSync(voiceFor(locale));
}

// --- Génération (file unique, dédoublonnage, cooldown d'échec) ---

const jobs = new Map<string, Promise<string>>();
const failures = new Map<string, number>();
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => undefined);
    return run;
}

async function generateAudio(locale: Locale, slug: string, text: string, file: string): Promise<void> {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const dir = path.dirname(file);
    const tmp = path.join(dir, `.${slug}.${process.pid}.${Date.now()}.mp3`);
    try {
        await new Promise<void>((resolve, reject) => {
            const child = spawn(piperPython(), [piperSynth(), '--model', voiceFor(locale), '--out', tmp], {
                stdio: ['pipe', 'ignore', 'pipe'],
                windowsHide: true,
            });
            let stderr = '';
            child.stderr.on('data', (chunk: Buffer) => {
                if (stderr.length < 4000) stderr += chunk.toString();
            });
            const timer = setTimeout(() => {
                child.kill('SIGKILL');
                reject(new Error('piper timeout'));
            }, audioGenTimeoutMs());
            child.on('error', (e) => {
                clearTimeout(timer);
                reject(e);
            });
            child.on('close', (code) => {
                clearTimeout(timer);
                if (code === 0) resolve();
                else reject(new Error(`piper exit ${code}: ${stderr.slice(0, 500)}`));
            });
            child.stdin.on('error', () => {
                /* EPIPE si le processus meurt avant la fin de l'écriture */
            });
            child.stdin.end(text, 'utf8');
        });
        const stat = await fs.stat(tmp);
        if (stat.size < 512) throw new Error('audio vide');
        await fs.rename(tmp, file);
    } catch (e) {
        await fs.unlink(tmp).catch(() => undefined);
        throw e;
    }
    // Purge des anciens fichiers du même slug (hash précédent)
    try {
        const prefix = `${slug}.`;
        for (const name of await fs.readdir(dir)) {
            if (name.startsWith(prefix) && name.endsWith('.mp3') && name !== path.basename(file)) {
                await fs.unlink(path.join(dir, name)).catch(() => undefined);
            }
        }
    } catch {
        /* purge best-effort */
    }
}

/**
 * Retourne le chemin du MP3 de l'article (génère si absent).
 * La promesse de génération continue en arrière-plan même si l'appelant arrête d'attendre.
 */
export async function ensureAudio(locale: Locale, slug: string, text: string): Promise<string> {
    const hash = audioHash(locale, text);
    const file = audioFilePath(locale, slug, hash);
    if (existsSync(file)) return file;
    const key = `${locale}/${slug}.${hash}`;
    const failedAt = failures.get(key);
    if (failedAt && Date.now() - failedAt < 30000) {
        throw new Error('génération audio en échec récent (cooldown)');
    }
    let job = jobs.get(key);
    if (!job) {
        job = enqueue(() => generateAudio(locale, slug, text, file))
            .then(() => file)
            .catch((e) => {
                failures.set(key, Date.now());
                throw e;
            })
            .finally(() => {
                jobs.delete(key);
            });
        jobs.set(key, job);
        job.catch(() => undefined); // pas de rejet non géré si l'appelant a déjà abandonné
    }
    return job;
}
