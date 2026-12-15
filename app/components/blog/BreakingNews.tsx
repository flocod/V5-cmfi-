import React from 'react';
import { TickerItem } from '@/app/types';

interface BreakingNewsProps {
    items: TickerItem[];
    label: string;
}

export const BreakingNews: React.FC<BreakingNewsProps> = ({ items, label }) => {
    return (
        <div className="w-full border-y border-gray-200 dark:border-neutral-800 bg-background">
            <div className="container mx-auto flex items-stretch">
                {/* Label */}
                <div className="bg-brand-red text-white px-4 py-3 text-xs font-bold uppercase whitespace-nowrap flex items-center z-10 shadow-md">
                    {label}
                </div>

                {/* Scrolling Content */}
                <div className="flex-grow overflow-x-auto hide-scrollbar flex items-center py-3 px-4 space-x-8">
                    {items.map((item, index) => (
                        <a key={index} href={item.href ?? '#'} className="flex-shrink-0 flex flex-col md:flex-row md:items-center gap-1 md:gap-3 group cursor-pointer">
                            <span className="text-brand-red dark:text-red-400 text-xs font-bold font-serif italic">
                                {item.time}
                            </span>
                            <span className="text-xs md:text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors duration-150 line-clamp-1 md:line-clamp-none">
                                {item.text}
                            </span>
                        </a>
                    ))}
                </div>
            </div>
        </div>
    );
};
