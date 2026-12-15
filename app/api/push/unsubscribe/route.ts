import { NextRequest, NextResponse } from 'next/server';
import { removeSubscription } from '@/lib/push-store';

export const dynamic = 'force-dynamic';

/** Supprime un abonnement Web Push (désabonnement depuis le navigateur). */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const endpoint = body?.endpoint;
        if (typeof endpoint !== 'string' || endpoint.length < 10) {
            return NextResponse.json({ error: 'invalid-endpoint' }, { status: 400 });
        }
        await removeSubscription(endpoint);
        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ error: 'error' }, { status: 500 });
    }
}
