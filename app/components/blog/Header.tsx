"use client"

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Moon, Monitor, Search } from 'lucide-react';
import { Separator } from "@/components/ui/separator"
import LogoName from '../LogoName';
import { NavigationOverlay } from '../Menumobile';
import { CartButton } from '@/app/components/boutique/CartButton';
import { useThemeStore } from '@/app/store/useThemeStore';
import { useRadio } from '@/app/components/radio/RadioProvider';
import { localePath, switchLocalePath, t, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { RUBRIQUES, rubriqueLabel } from '@/lib/nav';

export const Header: React.FC<{ locale: Locale }> = ({ locale }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { theme, cycleTheme } = useThemeStore();
    const { togglePanel, panelOpen, isPlaying } = useRadio();
    const dict = getDictionary(locale);
    const pathname = usePathname();
    const otherLocale: Locale = locale === 'fr' ? 'en' : 'fr';
    const switchHref = switchLocalePath(pathname || '/', otherLocale);
    const isActive = (path: string) =>
        path === `/${locale}` ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
    const navCls = (active: boolean) =>
        `shrink-0 whitespace-nowrap transition-colors duration-150 ${active ? 'text-brand-blue dark:text-blue-400' : 'hover:text-brand-blue dark:hover:text-blue-400'}`;
    const themeLabel = dict.header.theme.modes[theme];
    const themeAria = t(dict.header.theme.label, { mode: themeLabel });

    // Nav desktop : la molette verticale fait défiler les liens horizontalement.
    // React onWheel est passif (preventDefault impossible) → listener natif non-passif.
    const desktopNavRef = useRef<HTMLElement>(null);
    useEffect(() => {
        const el = desktopNavRef.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
            const max = el.scrollWidth - el.clientWidth;
            if (max <= 0) return;
            if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max)) return;
            e.preventDefault();
            el.scrollLeft = Math.max(0, Math.min(max, el.scrollLeft + e.deltaY));
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, []);

    return (
        <header className="w-full select-none font-graphik bg-background border-b border-border sticky top-0 z-50">


            {/* Main Navigation */}
            <div className=" mx-auto  pl-10 max-[1024px]:px-4 h-13 flex items-center justify-between">
                <div className='flex min-w-0 flex-1 items-center gap-15 max-[1400px]:gap-8'>

                    {/* Logo (cliquable : retour à l'accueil) */}
                    <Link href={localePath(locale, '/')} aria-label={dict.header.backHome} className="inline-flex min-w-0 items-center">
                        <LogoName className='w-[10em] max-w-full dark:brightness-0 dark:invert' />
                    </Link>
                    {/* Desktop Menu : rubriques (défile horizontalement si la place manque) */}
                    <nav ref={desktopNavRef} className="max-[1279px]:hidden hide-scrollbar font-medium flex min-w-0 flex-1 items-center gap-4 overflow-x-auto whitespace-nowrap uppercase text-[13px] tracking-wide text-gray-700 dark:text-gray-300">
                        <Link href={localePath(locale, '/')} className={navCls(isActive(`/${locale}`))}>{dict.header.frontPage}</Link>
                        <Link href={localePath(locale, '/en-direct')} className={`inline-flex items-center gap-1.5 ${navCls(isActive(`/${locale}/en-direct`))}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" aria-hidden="true" />
                            {dict.header.live}
                        </Link>
                        {RUBRIQUES.map((r) => (
                            <Link key={r.slug} href={`/${locale}/rubrique/${r.slug}`} className={navCls(isActive(`/${locale}/rubrique/${r.slug}`))}>
                                {rubriqueLabel(r, locale)}
                            </Link>
                        ))}
                        <Link href={`/${locale}/boutique`} className={`font-bold ${navCls(isActive(`/${locale}/boutique`))}`}>
                            {dict.boutique.title}
                        </Link>
                    </nav>

                </div>

                <div className='flex h-full shrink-0'>

                    {/* Top Utility Bar (Desktop) */}
                    <div className="flex justify-between items-center text-md pr-6 max-[1150px]:pl-4  text-gray-600 dark:text-gray-300 gap-2 min-[451px]:gap-4 min-[601px]:gap-6 max-[600px]:pr-0">
                        <Separator className='bg-border h-full' decorative={true} orientation='vertical' />
                        <Link
                            href={localePath(locale, '/recherche')}
                            aria-label={dict.header.search}
                            title={dict.header.search}
                            className="flex hover:text-accent dark:hover:text-blue-400 items-center justify-center cursor-pointer transition-[color,transform] duration-150 ease-snappy active:scale-90"
                        >
                            <Search size={18} aria-hidden="true" />
                        </Link>
                        <CartButton locale={locale} />
                        <Separator className='bg-border h-full' decorative={true} orientation='vertical' />
                        <button
                            type="button"
                            onClick={togglePanel}
                            aria-haspopup="dialog"
                            aria-expanded={panelOpen}
                            aria-label={dict.header.listenRvc}
                            className={`flex hover:text-accent dark:hover:text-blue-400 items-center justify-center gap-2 cursor-pointer transition-[color,transform] duration-150 ease-snappy active:scale-90 ${panelOpen ? 'text-accent dark:text-blue-400' : ''}`}
                        >
                            <span className="relative">
                                <i className="fa-regular text-xl fa-signal-stream"></i>
                                {isPlaying && (
                                    <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-brand-red animate-pulse" aria-hidden="true" />
                                )}
                            </span>
                            <span className="max-[450px]:hidden leading-[1em] font-medium">RVC</span>
                        </button>
                        <Separator className='bg-border h-full' decorative={true} orientation='vertical' />

                        {/* Sélecteur de langue : un seul libellé (la langue vers laquelle basculer) */}
                        <Link
                            href={switchHref}
                            aria-label={dict.header.switchLanguage}
                            title={dict.header.switchLanguage}
                            className="flex hover:text-accent dark:hover:text-blue-400 items-center space-x-1 cursor-pointer transition-[color,transform] duration-150 ease-snappy active:scale-95"
                        >
                            <i className="fa-regular text-lg fa-globe" aria-hidden="true"></i>
                            <span className="font-bold">{otherLocale.toUpperCase()}</span>
                        </Link>
                        <Separator className='bg-border  h-full max-[600px]:hidden' decorative={true} orientation='vertical' />
                        <button
                            type="button"
                            onClick={cycleTheme}
                            suppressHydrationWarning
                            aria-label={themeAria}
                            title={themeAria}
                            className="flex hover:text-accent dark:hover:text-blue-400 items-center text-xl justify-center max-[600px]:hidden cursor-pointer transition-[color,transform] duration-150 ease-snappy active:scale-90"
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
                        <div onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="flex hover:text-accent dark:hover:text-blue-400 cursor-pointer items-center text-2xl justify-center transition-[color,transform] duration-150 ease-snappy active:scale-90">
                            <i className={`fa-solid  fa-grid-2-plus ${isMobileMenuOpen ? "text-accent dark:text-blue-400" : ""}`}></i>
                        </div>
                    </div>
                </div>

            </div>

            {/* Barre de rubriques (mobile / tablette) — masquée quand le menu est ouvert */}
            {!isMobileMenuOpen && (
            <div className="hidden max-[1279px]:block border-t border-border">
                <div className="hide-scrollbar flex h-10 items-center gap-5 overflow-x-auto whitespace-nowrap px-4 text-[12px] font-medium uppercase tracking-wide text-gray-700 dark:text-gray-300">
                    <Link href={localePath(locale, '/en-direct')} className="inline-flex shrink-0 items-center gap-1.5 font-bold text-brand-red dark:text-red-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" aria-hidden="true" />
                        {dict.header.live}
                    </Link>
                    {RUBRIQUES.map((r) => (
                        <Link key={r.slug} href={`/${locale}/rubrique/${r.slug}`} className={navCls(isActive(`/${locale}/rubrique/${r.slug}`))}>
                            {rubriqueLabel(r, locale)}
                        </Link>
                    ))}
                    <Link href={`/${locale}/boutique`} className={`font-bold ${navCls(isActive(`/${locale}/boutique`))}`}>
                        {dict.boutique.title}
                    </Link>
                </div>
            </div>
            )}

            <NavigationOverlay isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} locale={locale} />
        </header>
    );
};
