export const LOCALES = ['fr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';
export const LOCALE_COOKIE = 'NEXT_LOCALE';

export function isLocale(value: string): value is Locale {
    return (LOCALES as readonly string[]).includes(value);
}

/** Préfixe un chemin interne avec la locale : localePath('en', '/rubrique/x') → '/en/rubrique/x' */
export function localePath(locale: Locale, path: string): string {
    if (!path || path === '#') return path;
    if (!path.startsWith('/')) return path; // lien externe, mailto, tel…
    if (path === '/') return `/${locale}`;
    return `/${locale}${path}`;
}

/** Chemin équivalent dans l'autre langue (en conservant la page courante). */
export function switchLocalePath(pathname: string, next: Locale): string {
    const parts = pathname.split('/');
    if (parts[1] && isLocale(parts[1])) {
        parts[1] = next;
        return parts.join('/') || `/${next}`;
    }
    return `/${next}${pathname === '/' ? '' : pathname}`;
}

/** Remplace les paramètres {clé} d'un modèle de traduction. */
export function t(template: string, params: Record<string, string | number> = {}): string {
    return template.replace(/\{(\w+)\}/g, (match, key) =>
        key in params ? String(params[key]) : match,
    );
}
