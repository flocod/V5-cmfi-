import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_LOCALE, LOCALES, LOCALE_COOKIE, isLocale } from './lib/i18n/config';

const LOCALES_SET = new Set<string>(LOCALES);

/** Locale à utiliser : cookie de préférence, sinon Accept-Language, sinon français. */
function detectLocale(request: NextRequest): string {
    const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
    if (cookie && LOCALES_SET.has(cookie)) return cookie;

    const accept = request.headers.get('accept-language') ?? '';
    const tags = accept
        .split(',')
        .map((part) => part.split(';')[0].trim().toLowerCase())
        .filter(Boolean);
    for (const tag of tags) {
        const base = tag.split('-')[0];
        if (LOCALES_SET.has(base)) return base;
    }
    return DEFAULT_LOCALE;
}

/**
 * i18n par URL : /fr/... et /en/...
 * - une URL déjà préfixée passe (et mémorise la langue dans un cookie) ;
 * - une URL sans préfixe est redirigée vers /{langue}détectée{chemin}.
 */
export default function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const first = pathname.split('/')[1] ?? '';

    if (isLocale(first)) {
        const res = NextResponse.next();
        if (request.cookies.get(LOCALE_COOKIE)?.value !== first) {
            res.cookies.set(LOCALE_COOKIE, first, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
        }
        return res;
    }

    const locale = detectLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;
    const res = NextResponse.redirect(url);
    res.cookies.set(LOCALE_COOKIE, locale, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
    return res;
}

export const config = {
    // Tout sauf fichiers statiques, favicon, images et endpoints internes Next
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
