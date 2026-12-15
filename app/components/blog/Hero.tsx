import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

export interface HeroSecondaryItem {
    title: string;
    image: string;
    tag?: string;
    href: string;
    date?: string;
}

interface HeroProps {
    title: string;
    description: string;
    image: string;
    tag: string;
    href?: string;
    date?: string;
    secondary?: HeroSecondaryItem[];
}

export const Hero: React.FC<HeroProps> = ({ title, description, image, tag, href = '#', date, secondary = [] }) => {
    return (
        <section className="mx-auto">
            <div className="grid grid-cols-1 gap-6 px-4 py-5 md:px-10 md:py-8 lg:grid-cols-3 lg:gap-10">
                {/* Article principal */}
                <Link href={href} className="group lg:col-span-2 block">
                    <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-sm">
                        <Image
                            src={image}
                            alt={title}
                            height={1000}
                            width={1000}
                            className="w-full h-full object-cover object-top transition-transform duration-300 ease-snappy group-hover:scale-[1.03]"
                        />
                    </div>
                    <div className="mb-2 flex items-center gap-3">
                        <span className="inline-flex items-center rounded-none bg-brand-red px-2.5 py-1 font-graphik font-semibold text-xs uppercase text-white">
                            {tag}
                        </span>
                        {date && <span className="text-xs italic text-gray-400">{date}</span>}
                    </div>
                    <h1 className="text-3xl md:text-4xl lg:text-5xl font-degular leading-[1.02] line-clamp-3 font-bold text-gray-900 dark:text-gray-100 group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors">
                        {title}
                    </h1>
                    {description && (
                        <p className="mt-3 text-base leading-snug text-gray-600 dark:text-gray-300 md:text-lg line-clamp-3">
                            {description}
                        </p>
                    )}
                </Link>

                {/* Articles secondaires */}
                {secondary.length > 0 && (
                    <div className="flex flex-col divide-y divide-gray-100 dark:divide-neutral-800 lg:border-l lg:border-gray-100 dark:lg:border-neutral-800 lg:pl-8">
                        {secondary.map((s) => (
                            <Link
                                key={s.href}
                                href={s.href}
                                className="group flex gap-4 py-4 transition-transform duration-200 ease-snappy active:scale-[0.99] first:pt-0 last:pb-0"
                            >
                                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-sm md:h-24 md:w-32">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={s.image}
                                        alt={s.title}
                                        className="w-full h-full object-cover transition-transform duration-300 ease-snappy group-hover:scale-[1.05]"
                                    />
                                </div>
                                <div className="min-w-0">
                                    {s.tag && (
                                        <span className="mb-1 block text-[11px] font-bold uppercase text-brand-blue dark:text-blue-400">
                                            {s.tag}
                                        </span>
                                    )}
                                    <h3 className="font-condensed text-base font-bold leading-tight text-gray-900 dark:text-gray-100 group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors line-clamp-3 md:text-lg">
                                        {s.title}
                                    </h3>
                                    {s.date && <span className="mt-1 block text-xs italic text-gray-400">{s.date}</span>}
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};
