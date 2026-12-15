"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';

export interface FooterLink {
    label: string;
    href: string;
    external?: boolean;
}

export interface FooterColumn {
    title?: string;
    links: FooterLink[];
}

/** Liens rapides du footer (style Le Parisien) : 4 colonnes, repliables sur mobile. */
export const FooterQuickLinks: React.FC<{
    columns: FooterColumn[];
    labels: { show: string; hide: string };
}> = ({ columns, labels }) => {
    const [open, setOpen] = useState(false);

    return (
        <div>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="flex w-full items-center justify-between rounded-sm border border-gray-200 px-3 py-2.5 text-sm font-bold text-gray-800 transition-colors duration-150 hover:border-brand-blue dark:border-neutral-800 dark:text-gray-200 md:hidden"
            >
                <span>{open ? labels.hide : labels.show}</span>
                <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ease-snappy ${open ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                />
            </button>

            <div className={`${open ? 'block' : 'hidden'} mt-4 columns-1 gap-8 sm:columns-2 md:mt-0 md:block lg:columns-4`}>
                {columns.map((col, i) => (
                    <div key={i} className="mb-6 break-inside-avoid">
                        {col.title && (
                            <h3 className="mb-2 text-sm font-bold text-gray-900 dark:text-gray-100">{col.title}</h3>
                        )}
                        <ul className="space-y-1.5">
                            {col.links.map((l, j) => (
                                <li key={j}>
                                    {l.external ? (
                                        <a
                                            href={l.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block text-sm text-gray-500 transition-opacity duration-150 hover:opacity-70 dark:text-gray-400"
                                        >
                                            {l.label}
                                        </a>
                                    ) : (
                                        <Link
                                            href={l.href}
                                            className="block text-sm text-gray-500 transition-opacity duration-150 hover:opacity-70 dark:text-gray-400"
                                        >
                                            {l.label}
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    );
};
