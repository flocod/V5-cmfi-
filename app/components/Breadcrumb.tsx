import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbEntry {
    label: string;
    href?: string;
}

interface BreadcrumbProps {
    items: BreadcrumbEntry[];
    /** `onDark` pour les fonds bleus (en-têtes de rubrique). */
    tone?: 'default' | 'onDark';
}

/**
 * Fil d'Ariane accessible (nav + ol, aria-current sur la page courante).
 * Le dernier élément sans href est la page courante.
 */
export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, tone = 'default' }) => {
    const base = tone === 'onDark' ? 'text-blue-200' : 'text-gray-400';
    const link = tone === 'onDark' ? 'hover:text-white transition-colors' : 'hover:text-brand-blue dark:hover:text-blue-400 transition-colors';
    const current = tone === 'onDark' ? 'text-white' : 'text-gray-600 dark:text-gray-200';
    const sep = tone === 'onDark' ? 'text-blue-300' : 'text-gray-300 dark:text-neutral-600';

    return (
        <nav aria-label="Fil d'Ariane" className={`text-[11px] md:text-xs uppercase tracking-wide font-bold mb-4 ${base}`}>
            <ol className="flex flex-nowrap items-center gap-1.5 md:gap-2 min-w-0">
                {items.map((item, index) => (
                    <li
                        key={`${item.label}-${index}`}
                        className={`flex items-center gap-1.5 md:gap-2 min-w-0 ${item.href ? 'shrink-0' : 'flex-1'}`}
                    >
                        {index > 0 && <ChevronRight className={`w-3 h-3 shrink-0 ${sep}`} aria-hidden="true" />}
                        {item.href ? (
                            <Link href={item.href} className={`${link} whitespace-nowrap transition-colors duration-150`}>
                                {item.label}
                            </Link>
                        ) : (
                            <span className={`${current} truncate`} aria-current="page" title={item.label}>
                                {item.label}
                            </span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
};
