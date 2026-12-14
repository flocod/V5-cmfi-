import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { StandardCard } from '@/app/components/blog/Cards';
import { SectionHeader } from '@/app/components/blog/SectionHeader';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import {
    absoluteImage,
    absolutizeHtml,
    formatDateFR,
    getPostBySlug,
    getRelatedPosts,
    postToNewsItem,
    stripHtml,
} from '@/lib/ghost';

interface Props {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const post = await getPostBySlug(slug);
    if (!post) return { title: 'Article introuvable' };
    const description = post.meta_description || stripHtml(post.custom_excerpt || post.excerpt).slice(0, 160);
    const image = absoluteImage(post.feature_image);
    return {
        title: post.meta_title || post.title,
        description,
        openGraph: {
            title: post.title,
            description,
            type: 'article',
            publishedTime: post.published_at ?? undefined,
            images: image ? [{ url: image }] : undefined,
        },
    };
}

export default async function ArticlePage({ params }: Props) {
    const { slug } = await params;
    const post = await getPostBySlug(slug);
    if (!post) notFound();

    const related = await getRelatedPosts(post, 3);
    const featureImage = absoluteImage(post.feature_image);
    const tag = post.primary_tag;

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header />
            <main className="grow">
                <article className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
                    <Breadcrumb
                        items={[
                            { label: 'Accueil', href: '/' },
                            ...(tag ? [{ label: tag.name, href: `/rubrique/${tag.slug}` }] : []),
                            { label: post.title },
                        ]}
                    />

                    <h1 className="text-3xl md:text-5xl font-degular font-bold leading-tight text-gray-900 dark:text-gray-100 mb-4">
                        {post.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 font-medium mb-6 border-b border-gray-100 dark:border-neutral-800 pb-4">
                        <span className="italic">{formatDateFR(post.published_at)}</span>
                        {post.primary_author && <span>Par {post.primary_author.name}</span>}
                        {post.reading_time ? <span>{post.reading_time} min de lecture</span> : null}
                    </div>

                    {featureImage && (
                        <div className="relative mb-8 rounded-sm overflow-hidden aspect-[16/9]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={featureImage} alt={post.title} className="w-full h-full object-cover" />
                        </div>
                    )}

                    <div
                        className="ghost-content"
                        dangerouslySetInnerHTML={{ __html: absolutizeHtml(post.html) }}
                    />

                    {post.tags && post.tags.filter((t) => t.visibility === 'public').length > 0 && (
                        <div className="mt-10 pt-6 border-t border-gray-100 dark:border-neutral-800 flex flex-wrap gap-2">
                            {post.tags.filter((t) => t.visibility === 'public').map((t) => (
                                <Link key={t.id} href={`/rubrique/${t.slug}`}
                                   className="text-xs font-bold uppercase px-3 py-1 bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-300 hover:bg-brand-blue hover:text-white transition-colors">
                                    #{t.name}
                                </Link>
                            ))}
                        </div>
                    )}
                </article>

                {related.length > 0 && (
                    <section className="container mx-auto px-4 pb-12 max-w-6xl">
                        <SectionHeader title="À lire aussi" href={tag ? `/rubrique/${tag.slug}` : '/'} />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {related.map((p) => (
                                <StandardCard key={p.id} item={postToNewsItem(p)} />
                            ))}
                        </div>
                    </section>
                )}
            </main>
            <Footer />
        </div>
    );
}
