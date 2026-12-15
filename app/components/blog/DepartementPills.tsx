import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export interface DepartmentPill {
    name: string;
    href?: string;
}

export const DepartmentPills: React.FC<{ departments: DepartmentPill[] }> = ({ departments }) => {
    return (
        <div className="flex flex-wrap gap-3">
            {departments.map((dept, index) => (
                <Link
                    key={`${dept.name}-${index}`}
                    href={dept.href ?? '#'}
                    className="flex items-center bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 text-brand-blue dark:text-blue-400 font-bold text-xs md:text-sm px-4 py-2 rounded-full hover:bg-white hover:border-brand-blue dark:hover:border-blue-400 hover:shadow-sm transition-[background-color,border-color,box-shadow,color,transform] duration-150 ease-snappy active:scale-[0.97] group"
                >
                    {dept.name}
                    <ChevronRight size={14} className="ml-1 text-gray-400 group-hover:text-brand-blue transition-[color,transform] duration-150 ease-snappy group-hover:translate-x-0.5" />
                </Link>
            ))}
        </div>
    );
};
