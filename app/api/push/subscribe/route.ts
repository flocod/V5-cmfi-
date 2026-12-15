import { NextRequest, NextResponse } from 'next/server';
import { isValidSubscription, saveSubscription } from '@/lib/push-store';

export const dynamic = 'force-dynamic';

/** Enregistre (ou met à jour) un abonnement Web Push envoyé par le navigateur. */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const sub = body?.subscription;
        if (!isValidSubscription(sub)) {
            return NextResponse.json({ error: 'invalid-subscription' }, { status: 400 });
        }
        await saveSubscription(sub, req.headers.get('user-agent') ?? undefined);
        return NextResponse.json({ ok: true });
    } catch (e: unknown) {
        const message = e instanceof Error ? e.message : 'error';
        return NextResponse.json({ error: message }, { status: message === 'db-unavailable' ? 503 : 500 });
    }
}
