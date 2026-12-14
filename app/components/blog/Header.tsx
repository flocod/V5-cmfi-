"use client"

import React, { useState } from 'react';
import Link from 'next/link';
import { Sun, Moon, Monitor } from 'lucide-react';
import { Separator } from "@/components/ui/separator"
import LogoName from '../LogoName';
import MenuMobile, { NavigationOverlay } from '../Menumobile';
import { useThemeStore } from '@/app/store/useThemeStore';
import { useRadio } from '@/app/components/radio/RadioProvider';

export const Header: React.FC = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { theme, cycleTheme } = useThemeStore();
    const { togglePanel, panelOpen, isPlaying } = useRadio();

    const themeLabel = theme === 'light' ? 'clair' : theme === 'dark' ? 'sombre' : 'système (appareil)';

    return (
        <header className="w-full select-none font-degular bg-background border-b border-border sticky top-0 z-50">


            {/* Main Navigation */}
            <div className=" mx-auto  pl-10 max-[1024px]:px-4 h-13 flex items-center justify-between">
                <div className='flex justify-between gap-15'>

                    {/* Logo (cliquable : retour à l'accueil) */}
                    <Link href="/" aria-label="CMFI Douala — Retour à l'accueil" className="inline-flex items-center">
                        <LogoName className='w-[10em] dark:brightness-0 dark:invert' />
                    </Link>
                    {/* Desktop Menu */}
                    <nav className=" max-[1100px]:hidden  font-medium flex items-center uppercase space-x-8 text-md degular tracking-wide text-gray-700 dark:text-gray-300 ">
                        <Link href="/" className="text-brand-blue dark:text-blue-400 hover:text-accent dark:hover:text-blue-300">La une</Link>
                        <Link href="/rubrique/actualite" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">En continue</Link>
                        <Link href="/rubrique/videos" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Videos</Link>
                        <Link href="/#departements" className="hover:text-brand-blue dark:hover:text-blue-400 transition-colors">Departement</Link>
                    </nav>

                </div>

                <div className='flex justify-between h-full '>

                    {/* Top Utility Bar (Desktop) */}
                    <div className="flex justify-between items-center text-md pr-6 max-[1150px]:pl-4  text-gray-600 dark:text-gray-300 gap-6 max-[600px]:gap-4 max-[600px]:pr-0 max-[450px]:gap-3">
                        <Separator className='bg-border h-full' decorative={true} orientation='vertical' />
                        <button
                            type="button"
                            onClick={togglePanel}
                            aria-haspopup="dialog"
                            aria-expanded={panelOpen}
                            aria-label="Écouter les radios RVC en direct"
                            className={`flex hover:text-accent dark:hover:text-blue-400 items-center justify-center gap-2 cursor-pointer ${panelOpen ? 'text-accent dark:text-blue-400' : ''}`}
                        >
                            <span className="relative">
                                <i className="fa-regular text-xl fa-signal-stream"></i>
                                {isPlaying && (
                                    <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-brand-red animate-pulse" aria-hidden="true" />
                                )}
                            </span>
                            <span className="max-[450px]:hidden leading-[1em] font-medium">RVC</span>
                        </button>
                        <Separator className='bg-border h-full max-[380px]:hidden' decorative={true} orientation='vertical' />

                        <div className="flex  hover:text-accent dark:hover:text-blue-400 items-center space-x-2 cursor-pointer max-[380px]:hidden">
                            <i className="fa-regular text-lg fa-globe"></i>
                            <span>FR</span>
                        </div>
                        <Separator className='bg-border  h-full max-[600px]:hidden' decorative={true} orientation='vertical' />
                        <button
                            type="button"
                            onClick={cycleTheme}
                            suppressHydrationWarning
                            aria-label={`Thème : ${themeLabel} — changer (clair / sombre / système)`}
                            title={`Thème : ${themeLabel}`}
                            className="flex hover:text-accent dark:hover:text-blue-400 items-center text-xl justify-center max-[600px]:hidden cursor-pointer"
                        >
                            {theme === 'light' ? (
                                <Sun size={18} aria-hidden="true" />
                            ) : theme === 'dark' ? (
                                <Moon size={18} aria-hidden="true" />
                            ) : (
                                <Monitor size={18} aria-hidden="true" />
                            )}
                        </button>

                        <Separator className='bg-border h-full' decorative={true} orientation='vertical' />
                        <div onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="flex  hover:text-accent dark:hover:text-blue-400 cursor-pointer items-center text-2xl justify-center">
                            <i className={`fa-solid  fa-grid-2-plus ${isMobileMenuOpen ? "text-accent dark:text-blue-400" : ""}`}></i>
                        </div>
                    </div>
                </div>



                {/* Mobile Menu Toggle */}
                {/* <button
                    className="md:hidden p-2"
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                >
                    {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </button> */}
            </div>

            {/* Mobile Menu */}
            {/* {isMobileMenuOpen && (
                <div className="md:hidden bg-white border-t p-4 space-y-4 shadow-lg">
                    <nav className="flex flex-col space-y-4 font-bold text-sm uppercase">
                        <a href="#" className="text-brand-blue">La une</a>
                        <a href="#" className="text-gray-700">En continue</a>
                        <a href="#" className="text-gray-700">Videos</a>
                        <a href="#" className="text-gray-700">Departement</a>
                    </nav>
                    <div className="pt-4 border-t flex items-center justify-between text-gray-600">
                        <div className="flex items-center gap-2">
                            <Radio size={16} /> <span>RVC Douala</span>
                        </div>
                        <div className="flex gap-4">
                            <Facebook size={18} />
                            <Youtube size={18} />
                        </div>
                    </div>
                </div>
            )} */}


            <NavigationOverlay isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
        </header>
    );
};
