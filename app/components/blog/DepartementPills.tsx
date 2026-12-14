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
                    className="flex items-center bg-white border border-gray-200 text-brand-blue font-bold text-xs md:text-sm px-4 py-2 rounded-full hover:bg-white hover:border-brand-blue hover:shadow-sm transition-all group"
                >
                    {dept.name}
                    <ChevronRight size={14} className="ml-1 text-gray-400 group-hover:text-brand-blue" />
                </Link>
            ))}
        </div>
    );
};
