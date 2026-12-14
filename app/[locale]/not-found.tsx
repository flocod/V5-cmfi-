import React from 'react';
import Link from 'next/link';

export default function NotFound() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 text-center">
            <p className="text-7xl font-degular font-black text-brand-blue dark:text-blue-400">404</p>
            <h1 className="mt-4 text-2xl md:text-3xl font-degular font-bold text-gray-900 dark:text-gray-100">
                Page introuvable · Page not found
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-300">
                La page que vous cherchez n&apos;existe pas ou a été déplacée.
                <br />
                The page you are looking for doesn&apos;t exist or has been moved.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link href="/fr" className="bg-brand-blue text-white text-sm font-bold px-4 py-2 rounded-sm hover:bg-blue-800 transition-colors">
                    Accueil (FR)
                </Link>
                <Link href="/en" className="bg-brand-blue text-white text-sm font-bold px-4 py-2 rounded-sm hover:bg-blue-800 transition-colors">
                    Home (EN)
                </Link>
            </div>
        </div>
    );
}
