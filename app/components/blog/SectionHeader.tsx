import React from 'react';
import { ChevronRight } from 'lucide-react';

interface SectionHeaderProps {
    title: string;
    href?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, href = '#' }) => {
    return (
        <div className="flex items-center space-x-2 mb-6 group cursor-pointer">
            <h2 className="text-3xl font-serif font-bold text-gray-900 group-hover:text-brand-blue transition-colors">
                {title}
            </h2>
            <ChevronRight className="text-gray-400 group-hover:text-brand-blue transition-colors mt-1" size={28} />
        </div>
    );
};