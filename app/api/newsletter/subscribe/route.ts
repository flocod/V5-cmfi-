import { NextRequest } from 'next/server';
import { GHOST_URL } from '@/lib/ghost';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function json(data: Record<string, unknown>, status = 200): Response {
    return Response.json(data, { status });
}

/**
 * Inscription à la newsletter : relais serveur → Ghost Members (`send-magic-link`).
 * Ghost envoie l'e-mail de confirmation (lien magique via Mailgun) ; le clic crée le membre,
 * l'abonne à la newsletter et redirige vers le site.
 */
export async function POST(req: NextRequest): Promise<Response> {
    let body: { email?: unknown; locale?: unknown; website?: unknown };
    try {
        body = (await req.json()) as { email?: unknown; locale?: unknown; website?: unknown };
    } catch {
        return json({ ok: false, code: 'invalid' }, 400);
    }

    // Honeypot : champ caché rempli = robot → succès factice, aucun e-mail envoyé
    if (typeof body.website === 'string' && body.website.trim() !== '') {
        return json({ ok: true });
    }

    const email = typeof body.email === 'string' ? body.email.trim() : '';
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
        return json({ ok: false, code: 'invalid' }, 400);
    }
    const locale = body.locale === 'en' ? 'en' : 'fr';

    try {
        // Jeton d'intégrité exigé par Ghost 6 pour les routes Members publiques
        const tokenRes = await fetch(`${GHOST_URL}/members/api/integrity-token/`, { cache: 'no-store' });
        const integrityToken = tokenRes.ok ? (await tokenRes.text()).trim() : '';

        const ghostRes = await fetch(`${GHOST_URL}/members/api/send-magic-link/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Origin: SITE_URL,
            },
            body: JSON.stringify({
                email,
                emailType: 'subscribe',
                integrityToken,
                labels: ['newsletter'],
                redirect: `${SITE_URL}/${locale}`,
            }),
            cache: 'no-store',
        });

        if (ghostRes.ok) return json({ ok: true });
        if (ghostRes.status === 429) return json({ ok: false, code: 'rate' }, 429);
        if (ghostRes.status === 400) return json({ ok: false, code: 'invalid' }, 400);
        return json({ ok: false, code: 'error' }, 502);
    } catch {
        return json({ ok: false, code: 'error' }, 502);
    }
}
