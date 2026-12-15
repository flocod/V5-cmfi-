import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import * as webpush from 'web-push';
import { listSubscriptions, removeSubscription } from '@/lib/push-store';

export const dynamic = 'force-dynamic';

/**
 * Envoi des notifications Web Push.
 * Appelé par le webhook Ghost « post.published » (temps réel) :
 *   POST /api/push/notify?token=<PUSH_WEBHOOK_SECRET>
 * Corps : payload Ghost { post: { title, slug, feature_image, ... } }
 */

const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:contact@cmfidouala.com';

function tokenIsValid(req: NextRequest): boolean {
    const expected = process.env.PUSH_WEBHOOK_SECRET ?? '';
    const given = req.nextUrl.searchParams.get('token') ?? '';
    if (!expected || !given) return false;
    const a = createHash('sha256').update(expected).digest();
    const b = createHash('sha256').update(given).digest();
    return timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
    if (!tokenIsValid(req)) {
        return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
        return NextResponse.json({ error: 'vapid-not-configured' }, { status: 503 });
    }

    let payload: Record<string, unknown> = {};
    try {
        payload = await req.json();
    } catch {
        payload = {};
    }
    // Formats acceptés :
    //  - Ghost 5/6 : { post: { current: { ...post }, previous: { ... } } }
    //  - plus simple : { post: { ...post } } ou l'objet post directement
    const rawPost = (payload.post ?? payload) as {
        current?: Record<string, unknown>;
        title?: string;
        slug?: string;
        feature_image?: string | null;
    };
    const post = (rawPost?.current ?? rawPost) as {
        title?: string;
        slug?: string;
        feature_image?: string | null;
        custom_excerpt?: string | null;
        excerpt?: string | null;
    };
    const slug = typeof post?.slug === 'string' ? post.slug : '';
    if (!slug) {
        return NextResponse.json({ error: 'missing-post-slug' }, { status: 400 });
    }

    const title = typeof post.title === 'string' && post.title.trim() ? post.title.trim() : 'Nouvel article publié';
    const image = typeof post.feature_image === 'string' && post.feature_image ? post.feature_image : undefined;
    const notification = {
        title: 'CMFI Douala',
        body: title,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        image,
        url: `/fr/article/${slug}`,
        tag: `article-${slug}`,
    };

    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

    const subscriptions = await listSubscriptions();
    let sent = 0;
    let failed = 0;
    let removed = 0;

    await Promise.all(
        subscriptions.map(async (sub) => {
            try {
                await webpush.sendNotification(sub as unknown as webpush.PushSubscription, JSON.stringify(notification), {
                    TTL: 86400,
                    urgency: 'high',
                });
                sent += 1;
            } catch (e: unknown) {
                failed += 1;
                const statusCode = (e as { statusCode?: number })?.statusCode;
                // 404/410 : abonnement expiré ou révoqué → on le supprime
                if (statusCode === 404 || statusCode === 410) {
                    try {
                        await removeSubscription(sub.endpoint);
                        removed += 1;
                    } catch {
                        /* ignore */
                    }
                }
            }
        }),
    );

    return NextResponse.json({ ok: true, total: subscriptions.length, sent, failed, removed });
}
