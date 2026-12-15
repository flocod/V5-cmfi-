import React from 'react';
import Link from 'next/link';
import { Play, Clock } from 'lucide-react';
import { NewsItem, VideoItem, CompilationItem, UrgentItem } from '@/app/types';
import { t, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

// --- Standard News Card ---
export const StandardCard: React.FC<{ item: NewsItem }> = ({ item }) => {
    return (
        <Link href={item.href ?? '#'} className="group flex flex-col h-full transition-transform duration-200 ease-snappy active:scale-[0.98]">
            <div className="relative overflow-hidden mb-4 rounded-sm aspect-[3/2]">
                <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-300 ease-snappy group-hover:scale-[1.04]"
                />
            </div>
            <div className="flex flex-col flex-grow">
                {item.tag && (
                    <span className={`text-xs font-bold uppercase mb-2 ${item.tagColor === 'orange' ? 'text-orange-600 dark:text-orange-400' : 'text-brand-blue dark:text-blue-400'
                        }`}>
                        {item.tag}
                    </span>
                )}
                <span className="text-xs text-gray-400 mb-2 font-medium italic">{item.date}</span>
                <h3 className="text-lg font-condensed font-bold text-gray-900 dark:text-gray-100 mb-3 leading-tight group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors line-clamp-3">
                    {item.title}
                </h3>
                {item.author && (
                    <div className="mt-auto pt-2 text-xs text-gray-400 font-medium border-t border-gray-100 dark:border-neutral-800">
                        {item.author}
                    </div>
                )}
            </div>
        </Link>
    );
};

// --- Video Card ---
export const VideoCard: React.FC<{ item: VideoItem }> = ({ item }) => {
    return (
        <Link href={item.href ?? '#'} className="relative group cursor-pointer aspect-video overflow-hidden rounded-sm block transition-transform duration-200 ease-snappy active:scale-[0.98]">
            <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover transition-[transform,filter] duration-300 ease-snappy group-hover:scale-[1.05] brightness-75 group-hover:brightness-90"
            />
            {/* Play Button */}
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="bg-white rounded-full p-4 shadow-lg transform transition-transform duration-200 ease-snappy group-hover:scale-110">
                    <Play className="fill-brand-red text-brand-red ml-1" size={24} />
                </div>
            </div>
            {/* Overlay Content */}
            <div className="absolute bottom-0 left-0 p-4 w-full bg-gradient-to-t from-black/80 to-transparent">
                {item.tag && (
                    <span className="bg-brand-red text-white text-[10px] font-bold px-2 py-0.5 uppercase mb-2 inline-block">
                        {item.tag}
                    </span>
                )}
                <h3 className="text-white font-condensed font-bold text-sm md:text-base leading-snug line-clamp-2">
                    {item.title}
                </h3>
            </div>
        </Link>
    );
};

// --- Overlay Card (Vertical for Compilations, Standard for Testimonials) ---
// We use a generic prop type union here
export const OverlayCard: React.FC<{ item: CompilationItem | NewsItem, type: 'compilation' | 'testimonial', locale?: Locale }> = ({ item, type, locale = 'fr' }) => {
    const dict = getDictionary(locale);
    // Determine aspect ratio based on type
    const aspectClass = type === 'compilation' ? 'aspect-[3/4]' : 'aspect-[4/3]';
    const isCompilation = (item as CompilationItem).articleCount !== undefined;

    return (
        <Link href={item.href ?? '#'} className={`relative group cursor-pointer overflow-hidden rounded-sm block transition-transform duration-200 ease-snappy active:scale-[0.98] ${aspectClass}`}>
            <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover transition-[transform,filter] duration-300 ease-snappy group-hover:scale-[1.05] brightness-90 group-hover:brightness-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>

            <div className="absolute bottom-0 left-0 p-5 w-full">
                <span className={`text-white text-[10px] font-bold px-2 py-1 uppercase mb-2 inline-block ${type === 'testimonial' ? 'bg-orange-600' : 'bg-brand-red'
                    }`}>
                    {item.tag}
                </span>

                <h3 className="text-white font-condensed font-bold text-lg md:text-xl mb-2 leading-tight">
                    {item.title}
                </h3>

                {isCompilation && (
                    <p className="text-gray-300 text-xs font-medium border-t border-gray-600 pt-2 mt-2">
                        {t(dict.cards.compilationOf, { count: (item as CompilationItem).articleCount })}
                    </p>
                )}

                {!isCompilation && (item as NewsItem).date && (
                    <p className="text-gray-400 text-xs italic">
                        {(item as NewsItem).date}
                    </p>
                )}
            </div>
        </Link>
    );
};

// --- Urgent Footer Card ---
export const UrgentCard: React.FC<{ item: UrgentItem }> = ({ item }) => {
    return (
        <Link href={item.href ?? '#'} className="bg-brand-blue p-6 rounded-sm relative overflow-hidden group cursor-pointer hover:bg-blue-800 transition-[background-color,transform] duration-200 ease-snappy active:scale-[0.98] h-full block">
            <div className="mb-4">
                <span className="bg-brand-red text-white text-xs font-extrabold px-2 py-1 uppercase">
                    Urgent
                </span>
            </div>
            <h3 className="text-white font-bold text-lg md:text-xl leading-tight">
                {item.text}
            </h3>
            {/* Decorative element */}
            <div className="absolute -right-6 -bottom-6 w-20 h-20 bg-white/10 rounded-full group-hover:scale-150 transition-transform duration-300 ease-snappy"></div>
        </Link>
    );
}
