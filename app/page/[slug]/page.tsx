import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header } from '@/app/components/blog/Header';
import { Footer } from '@/app/components/blog/Footer';
import { Breadcrumb } from '@/app/components/Breadcrumb';
import { absolutizeHtml, getPageBySlug, stripHtml } from '@/lib/ghost';

interface Props {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const page = await getPageBySlug(slug);
    if (!page) return { title: 'Page introuvable' };
    return {
        title: page.meta_title || page.title,
        description: page.meta_description || stripHtml(page.custom_excerpt || page.excerpt).slice(0, 160),
    };
}

export default async function GhostPage({ params }: Props) {
    const { slug } = await params;
    const page = await getPageBySlug(slug);
    if (!page) notFound();

    return (
        <div className="min-h-screen flex flex-col bg-background">
            <Header />
            <main className="grow">
                <article className="container mx-auto px-4 py-8 md:py-12 max-w-3xl">
                    <Breadcrumb items={[{ label: 'Accueil', href: '/' }, { label: page.title }]} />
                    <h1 className="text-3xl md:text-5xl font-degular font-bold leading-tight text-gray-900 dark:text-gray-100 mb-8">
                        {page.title}
                    </h1>
                    <div
                        className="ghost-content"
                        dangerouslySetInnerHTML={{ __html: absolutizeHtml(page.html) }}
                    />
                </article>
            </main>
            <Footer />
        </div>
    );
}
