import React from 'react';
import { ChevronRight } from 'lucide-react';

export const DepartmentPills: React.FC<{ departments: string[] }> = ({ departments }) => {
    return (
        <div className="flex flex-wrap gap-3">
            {departments.map((dept, index) => (
                <a
                    key={index}
                    href="#"
                    className="flex items-center bg-white border border-gray-200 text-brand-blue font-bold text-xs md:text-sm px-4 py-2 rounded-full hover:bg-white hover:border-brand-blue hover:shadow-sm transition-all group"
                >
                    {dept}
                    <ChevronRight size={14} className="ml-1 text-gray-400 group-hover:text-brand-blue" />
                </a>
            ))}
        </div>
    );
};