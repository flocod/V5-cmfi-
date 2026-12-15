import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

interface HeroProps {
    title: string;
    description: string;
    image: string;
    tag: string;
    href?: string;
}

export const Hero: React.FC<HeroProps> = ({ title, description, image, tag, href = '#' }) => {
    return (
        <section className="mx-auto pt-4 md:pt-6">
            <Link href={href} className='flex max-[1024px]:flex-col-reverse max-[1024px]:pb-2 group'>
                <div className="w-[50%] px-10 py-15 max-[1024px]:w-full max-[1024px]:px-4 max-[1024px]:py-4">

                    {/* Left Content */}
                    <div className="w-full  space-y-2">
                        <span className="inline-flex items-center rounded-none bg-brand-red px-2.5 py-1 font-degular font-medium text-sm md:text-base uppercase text-white">
                            {tag}
                        </span>


                        <h1 className="text-3xl md:text-4xl lg:text-7xl font-degular leading-[.9em] line-clamp-3 font-bold  text-gray-900 dark:text-gray-100 group-hover:text-brand-blue dark:group-hover:text-blue-400 transition-colors">
                            {title}
                        </h1>

                        <p className="text-gray-600 dark:text-gray-300  text-lg  leading-[1.2em] line-clamp-4">
                            {description}
                        </p>
                    </div>



                </div>

                {/* Right Image */}
                <div className="w-[50%] h-[50vh] max-[1024px]:h-[40vh]  relative cursor-pointer overflow-hidden max-[1024px]:w-full">
                    <Image
                        src={image}
                        alt={title}
                        height={1000}
                        width={1000}
                        className="w-full h-full object-cover object-top transition-transform duration-300 ease-snappy group-hover:scale-[1.03]"
                    />
                </div>
            </Link>
        </section>
    );
};
