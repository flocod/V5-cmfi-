import React from 'react';
import { HERO_DATA } from '@/lib/constants';
import Image from 'next/image';
import { Badge } from "@/components/ui/badge"
import { TypographyH1 } from '../TypographyH1';

export const Hero: React.FC = () => {
    return (
        <section className=" mx-auto">
            <div className='flex max-[1024px]:flex-col-reverse max-[1024px]:pb-2'>
                <div className="w-[50%] px-10 py-15 max-[1024px]:w-full max-[1024px]:px-4 max-[1024px]:py-4">

                    {/* Left Content */}
                    <div className="w-full  space-y-2">
                        {/* <span className="inline-block bg-accent font-degular font-regular text-white text-xs px-3 py-1 uppercase tracking-wider">
                            {HERO_DATA.tag}
                        </span> */}

                        <Badge className='rounded-none bg-accent font-medium font-degular text-md'> {HERO_DATA.tag}</Badge>


                        <h1 className="text-3xl md:text-4xl lg:text-7xl font-degular leading-[.9em] line-clamp-3 font-bold  text-gray-900">
                            {HERO_DATA.title}
                        </h1>

                        <p className="text-gray-600  text-lg  leading-[1.2em] line-clamp-4">
                            {HERO_DATA.description}
                        </p>
                    </div>



                </div>

                {/* Right Image */}
                <div className="w-[50%] h-[50vh] max-[1024px]:h-[40vh]  relative group cursor-pointer overflow-hidden max-[1024px]:w-full">
                    <Image
                        src={HERO_DATA.image}
                        alt={HERO_DATA.title}
                        height={1000}
                        width={1000}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                </div>
            </div>
        </section>
    );
};