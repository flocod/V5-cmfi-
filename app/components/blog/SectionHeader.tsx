import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface SectionHeaderProps {
    title: string;
    href?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, href = '#' }) => {
    const content = (
        <>
            <h2 className="text-3xl font-condensed font-bold text-gray-900 dark:text-gray-100 group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors">
                {title}
            </h2>
            <ChevronRight className="text-gray-400 group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-[color,transform] duration-200 ease-snappy group-hover:translate-x-1 mt-1" size={28} />
        </>
    );

    if (!href || href === '#') {
        return <div className="flex items-center space-x-2 mb-6 group">{content}</div>;
    }

    return (
        <Link href={href} className="flex items-center space-x-2 mb-6 group cursor-pointer w-fit">
            {content}
        </Link>
    );
};
