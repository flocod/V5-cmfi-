import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { StandardCard } from '@/app/components/blog/Cards';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { getPosts, getTagBySlug, postToNewsItem } from '@/lib/ghost';

interface Props {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ page?: string }>;
}

const PAGE_SIZE = 9;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const tag = await getTagBySlug(slug);
    if (!tag) return { title: 'Rubrique introuvable' };
    return {
        title: tag.name,
        description: tag.description || `Toute l'actualité de la rubrique ${tag.name} — CMFI Douala.`,
    };
}

export default async function RubriquePage({ params, searchParams }: Props) {
    const { slug } = await params;
    const { page: pageParam } = await searchParams;
    const page = Math.max(1, parseInt(pageParam ?? '1', 10) || 1);

    const tag = await getTagBySlug(slug);
    if (!tag) notFound();

    let posts: Awaited<ReturnType<typeof getPosts>>['posts'] = [];
    let pagination: Awaited<ReturnType<typeof getPosts>>['pagination'];
    try {
        const res = await getPosts({ limit: PAGE_SIZE, page, filter: `tag:'${slug}'` });
        posts = res.posts;
        pagination = res.pagination;
    } catch {
        posts = [];
    }

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header />
            <main className="grow">
                <section className="bg-brand-blue text-white py-10 mb-8">
                    <div className="container mx-auto px-4">
                        <Breadcrumb
                            tone="onDark"
                            items={[{ label: 'Accueil', href: '/' }, { label: tag.name }]}
                        />
                        <p className="text-xs uppercase tracking-widest text-blue-200 font-bold mb-2">Rubrique</p>
                        <h1 className="text-3xl md:text-5xl font-degular font-bold">{tag.name}</h1>
                        {tag.description && <p className="text-blue-100 mt-2 max-w-2xl">{tag.description}</p>}
                    </div>
                </section>

                <section className="container mx-auto px-4 pb-12">
                    {posts.length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400 italic">Aucun article dans cette rubrique pour le moment.</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                            {posts.map((p) => (
                                <StandardCard key={p.id} item={postToNewsItem(p)} />
                            ))}
                        </div>
                    )}

                    {pagination && pagination.pages > 1 && (
                        <div className="flex items-center justify-center gap-4 mt-10">
                            {pagination.prev ? (
                                <Link href={`/rubrique/${slug}?page=${pagination.prev}`}
                                   className="px-4 py-2 border border-gray-200 dark:border-neutral-700 text-sm font-bold uppercase hover:bg-brand-blue hover:text-white transition-colors">
                                    Précédent
                                </Link>
                            ) : null}
                            <span className="text-sm text-gray-400 font-medium">
                                Page {pagination.page} / {pagination.pages}
                            </span>
                            {pagination.next ? (
                                <Link href={`/rubrique/${slug}?page=${pagination.next}`}
                                   className="px-4 py-2 border border-gray-200 dark:border-neutral-700 text-sm font-bold uppercase hover:bg-brand-blue hover:text-white transition-colors">
                                    Suivant
                                </Link>
                            ) : null}
                        </div>
                    )}
                </section>
            </main>
            <Footer />
        </div>
    );
}
