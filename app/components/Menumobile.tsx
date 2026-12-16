"use client"

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Menu, X, Search, User, PlayCircle, ChevronRight, Sun, Moon, Monitor } from 'lucide-react';

import { motion, AnimatePresence } from "framer-motion";
import { useThemeStore } from "@/app/store/useThemeStore";
import { localePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
// --- TYPES & DATA ---

type MenuItem = {
    label: string;
    isHeader?: boolean;
    href?: string;
};

// const MENU_ITEMS: MenuItem[] = [
//     { label: "À LA UNE", isHeader: true },
//     { label: "Politique" },
//     { label: "Social et Économie" },
//     { label: "Société" },
//     { label: "Monde" },
//     { label: "Culture et savoir" },
//     { label: "Médias" },
//     { label: "En débat" },
//     { label: "Sciences" },
//     { label: "Histoire" },
//     // { label: "Sports" },
//     // { label: "Vie quotidienne" },
// ];

// const THEMES: MenuItem[] = [
//     { label: "THÉMATIQUES", isHeader: true },
//     { label: "Les enquêtes de l'Humanité" },
//     { label: "L'actu en vidéo" },
//     { label: "Capital vs Travail" },
//     { label: "Politique et citoyenneté" },
//     // { label: "Féminisme" },
//     // { label: "Environnement" },
//     // { label: "Extrême droite" },
// ];


// Basé sur les sections "About", "Events" et "Nations" du texte source
export const MENU_ITEMS: MenuItem[] = [
    { label: "À LA UNE", isHeader: true },
    { label: "Blog & Articles", href: "/rubrique/actualite" },
    { label: "Boutique", href: "/boutique" },
    { label: "DÉPARTEMENTS & INSTITUTIONS", isHeader: true },
    // Entrées masquées pour l'instant : elles ne mènent encore vers aucune page.
    // { label: "Formation (Training)" },       // Training Institutions (WUPF, SKSG...)
    // { label: "Prière & Jeûne" },             // Prayer Institutions (WCPFC...)
    // { label: "Œuvres de Miséricorde" },      // Mercy Works (House of Hope, Orphanage)
    // { label: "Institutions Académiques" },   // Academic (Schools, University)
    { label: "Jeunesse & Étudiants", href: "/rubrique/mouvementdesjeunes" },       // Youth And Student Ministry

    { label: "MÉDIAS & RESSOURCES", isHeader: true },
    // { label: "Radio (RVC)" }, // la radio reste accessible via le bouton RVC de l'en-tête
    // { label: "Livres (CPH / ZTF Books)" },
    { label: "Audio-Visuel", href: "/rubrique/videos" },
];

// Basé sur les sections "Departments", "Institutions" et "Resources" du texte source
export const THEMES: MenuItem[] = [
    // Blocs masqués pour l'instant : ces entrées ne mènent encore vers aucune page.
    // { label: "DÉPARTEMENTS & INSTITUTIONS", isHeader: true },
    // { label: "Formation (Training)" },       // Training Institutions (WUPF, SKSG...)
    // { label: "Prière & Jeûne" },             // Prayer Institutions (WCPFC...)
    // { label: "Œuvres de Miséricorde" },      // Mercy Works (House of Hope, Orphanage)
    // { label: "Institutions Académiques" },   // Academic (Schools, University)
    // { label: "Jeunesse & Étudiants" },       // Youth And Student Ministry

    // { label: "MÉDIAS & RESSOURCES", isHeader: true },
    // { label: "Radio (RVC)" },
    // { label: "Livres (CPH / ZTF Books)" },
    // { label: "Audio-Visuel" },

    { label: "À PROPOS (WHO WE ARE)", isHeader: true },
    { label: "Notre Vision", href: "/page/notre-vision" },      // Our Vision
    { label: "Notre But", href: "/page/notre-but" },         // Our Goal
    { label: "Notre Mission", href: "/page/notre-mission" },     // Our Mission
    { label: "Notre Ministère", href: "/page/notre-ministere" },   // Our Ministry
    { label: "Notre Histoire", href: "/page/notre-histoire" },    // Our History
    { label: "Le Fondateur (ZTF)", href: "/page/le-fondateur" },// Founder

    { label: "EXPLORER", isHeader: true },
    // { label: "Nations" },
    // { label: "Événements (PFC)" },
    { label: "Contact", href: "/page/nous-ecrire" },

];

// Background names for the purple texture
const VICTIM_NAMES = [
    "MELODY 24 ANS", "GERALDINE 45 ANS", "SONIA 32 ANS", "MARIA 55 ANS",
    "ISABELLE 42 ANS", "NATHALIE 49 ANS", "MONIQUE 63 ANS", "DAWN 65 ANS",
    "CHRISTELLE 36 ANS", "TATIANA 26 ANS", "MANON 25 ANS", "NANCY 33 ANS",
    "ALEXANDRA 27 ANS", "LORENE 45 ANS", "ARMELLA 54 ANS", "AGNES 68 ANS",
    "EMELINE 23 ANS", "JACQUELINE 88 ANS", "JESSICA 27 ANS", "SANDY 36 ANS",
    "BANASSA 32 ANS", "GAETANE 30 ANS", "SYLVIE 60 ANS", "ADELINE 25 ANS"
];

// --- COMPONENTS ---

const Header = () => (
    <header className="flex justify-between items-center px-4 py-3 bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="flex items-center gap-4">
            <button className="p-1 hover:bg-gray-100 rounded-full">
                <Search className="w-6 h-6 text-gray-800" />
            </button>
        </div>
        <div className="flex-1 text-center">
            {/* Logo Placeholder reusing text style for simplicity if image not available, 
          but designed to match the red header block in the image */}
            <div className="inline-block bg-[#E2001A] text-white px-2 py-1 font-serif font-black text-2xl tracking-tighter">
                l&apos;Humanité
            </div>
        </div>
        <div className="flex items-center gap-4">
            <button className="p-1 hover:bg-gray-100 rounded-full">
                <User className="w-6 h-6 text-gray-800" />
            </button>
        </div>
    </header>
);

const PurpleSection = () => {
    return (
        <section className="relative w-full bg-[#9C278A] overflow-hidden text-white min-h-[500px] flex flex-col items-center justify-center p-6">
            {/* Texture Background (Names) */}
            <div className="absolute inset-0 flex flex-wrap content-start gap-2 opacity-20 pointer-events-none select-none overflow-hidden p-2 leading-none">
                {Array.from({ length: 10 }).map((_, i) => (
                    <React.Fragment key={i}>
                        {VICTIM_NAMES.map((name, j) => (
                            <span key={`${i}-${j}`} className="text-xs sm:text-sm font-bold uppercase font-sans transform -rotate-2">
                                {name}
                            </span>
                        ))}
                    </React.Fragment>
                ))}
            </div>

            {/* Overlay Gradient for depth */}
            <div className="absolute inset-0 bg-linear-to-b from-transparent via-[#9C278A]/50 to-[#5a104d] mix-blend-multiply" />

            {/* Content */}
            <div className="relative z-10 flex flex-col items-center text-center max-w-md mx-auto mt-8">
                {/* Badge */}
                <div className="bg-white transform -skew-x-12 mb-4 px-1">
                    <span className="block transform skew-x-12 text-[#E2001A] font-black text-lg uppercase tracking-wide px-3 py-1">
                        Féminicides
                    </span>
                </div>

                {/* Main Title */}
                <h1 className="text-6xl sm:text-7xl font-black uppercase leading-[0.85] tracking-tight drop-shadow-lg mb-4 font-sans">
                    L&apos;INERTIE<br />
                    <span className="text-7xl sm:text-8xl">TUE</span>
                </h1>

                {/* Subtext */}
                <p className="text-sm sm:text-base font-medium leading-snug max-w-xs mx-auto opacity-90 font-sans mb-2">
                    Depuis le 1er janvier, 145 femmes sont mortes, tuées par un conjoint,
                    un mari, un ex, un fils...
                </p>
                <p className="text-xs sm:text-sm font-bold leading-snug max-w-xs mx-auto text-pink-200">
                    Ce fléau est aggravé par l&apos;inaction politique et le manque de moyens.
                    <span className="ml-2 bg-white text-[#9C278A] text-[10px] px-1 rounded">P. 2</span>
                </p>
            </div>
        </section>
    );
};

const MagazineSection = () => {
    return (
        <section className="relative bg-white w-full min-h-[500px] p-6 overflow-hidden">

            {/* Floating Banknotes Decoration (CSS Shapes) */}
            <div className="absolute top-10 right-4 w-16 h-10 bg-green-100 opacity-50 rotate-12 border border-green-300 rounded-sm blur-[1px]" />
            <div className="absolute bottom-20 left-4 w-20 h-12 bg-green-100 opacity-50 -rotate-12 border border-green-300 rounded-sm blur-[1px]" />
            <div className="absolute top-1/3 left-10 w-12 h-8 bg-green-50 opacity-60 rotate-45 border border-green-200 rounded-sm" />

            <div className="flex flex-row h-full">
                {/* Side Vertical Logo */}
                <div className="hidden sm:flex w-12 flex-col justify-center items-center border-r border-gray-200 mr-4">
                    <span className="transform -rotate-90 whitespace-nowrap text-gray-400 font-bold text-xl tracking-widest uppercase">
                        Huma Magazine
                    </span>
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col items-center justify-center text-center relative z-10">
                    {/* Magazine Header */}
                    <div className="mb-6 text-left w-full pl-2">
                        <h3 className="text-[#C5A059] font-serif font-bold text-2xl leading-none">
                            l&apos;Huma<br />
                            <span className="text-gray-400 font-sans text-sm uppercase tracking-widest font-normal">magazine</span>
                        </h3>
                    </div>

                    {/* Main Gold Title */}
                    <div className="relative mb-4">
                        <h2 className="text-5xl sm:text-6xl font-black uppercase tracking-tighter leading-none font-sans
              text-transparent bg-clip-text bg-linear-to-b from-[#F8E396] via-[#D4AF37] to-[#8A6E2F]
              filter drop-shadow-md"
                            style={{ textShadow: '2px 2px 0px rgba(0,0,0,0.1)' }}
                        >
                            Exilés<br />
                            Fiscaux<br />
                            De France
                        </h2>
                        <div className="mt-2 bg-[#3e4d28] text-white font-bold py-1 px-6 inline-block transform -rotate-1 shadow-lg text-xl">
                            LE TOP 20
                        </div>
                    </div>

                    {/* Article Preview Text */}
                    <div className="bg-[#D4AF37] text-white p-4 w-full -mx-6 mb-4 shadow-inner">
                        <p className="font-bold text-sm sm:text-base leading-tight">
                            Sur les 60 milliardaires les plus riches de France, un tiers sont des exilés fiscaux.
                        </p>
                    </div>

                    <div className="text-gray-600 text-xs sm:text-sm leading-snug max-w-sm mx-auto mb-12">
                        <p className="mb-2">
                            <span className="font-bold text-gray-900">LVMH, Chanel, Hermès...</span> des fortunes qui échappent à l'impôt.
                        </p>
                        <p>Un bouclier fiscal pourrait empêcher l&apos;asséchement des comptes publics.</p>
                    </div>
                </div>
            </div>
        </section>
    );
};

// export const NavigationOverlay = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
//     if (!isOpen) return null;

//     return (
//         <div className="fixed inset-0 -z-1 flex flex-col bg-white animate-in pt-13 slide-in-from-left slide-out-to-right duration-300 lg:w-[500px]">
//             {/* Header of Overlay */}
//             {/* <div className="flex items-center justify-between px-4 py-4 pl-4 lg:pl-10  border-b border-gray-200 bg-gray-50">
//                 <span className="font-bold text-lg uppercase tracking-widest text-gray-900">Menu</span>
//                 <button onClick={onClose} className="p-2 bg-gray-200 rounded-full hover:bg-gray-300 transition">
//                     <X className="w-6 h-6 text-gray-800" />
//                 </button>
//             </div> */}

//             {/* Scrollable Content */}
//             <div className="flex-1 overflow-y-auto border-t border-border pl-4 lg:pl-10 p-6  pt-2 lg:pt-6  space-y-0">

//                 {/* Section 1 */}
//                 <nav className="space-y-0">
//                     {MENU_ITEMS.map((item, idx) => (
//                         <div key={idx} className={`${item.isHeader ? 'pt-2' : ''}`}>
//                             {item.isHeader ? (
//                                 <h3 className="font-bold text-xl uppercase tracking-wider inline-block">
//                                     {item.label}
//                                 </h3>
//                             ) : (
//                                 <a href="#" className="flex items-center justify-between text-xl font-medium font-graphik text-gray-800 dark:text-gray-200 hover:text-red-600 dark:hover:text-red-400 transition-colors py-0 pb-1 border-b border-gray-100 dark:border-neutral-800 group">
//                                     <span>{item.label}</span>
//                                     <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
//                                 </a>
//                             )}
//                         </div>
//                     ))}
//                 </nav>

//                 {/* Section 2 */}
//                 <nav className="space-y-0">
//                     {THEMES.map((item, idx) => (
//                         <div key={idx} className={`${item.isHeader ? 'pt-4' : ''}`}>
//                             {item.isHeader ? (
//                                 <h3 className="font-bold text-xl uppercase tracking-wider inline-block">
//                                     {item.label}
//                                 </h3>
//                             ) : (
//                                 <a href="#" className="flex items-center justify-between text-xl font-medium font-graphik text-gray-800 dark:text-gray-200 hover:text-red-600 dark:hover:text-red-400 transition-colors py-0 pb-1 border-b border-gray-100 dark:border-neutral-800 group">
//                                     <span>{item.label}</span>
//                                     <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
//                                 </a>
//                             )}
//                         </div>
//                     ))}
//                 </nav>

//                 {/* Video Teaser */}
//                 <div className="mt-8 bg-accent text-white p-4 rounded-lg">
//                     <div className="flex items-center gap-2 mb-2 text-white font-bold text-lg uppercase">
//                         <PlayCircle className="w-5 h-5" />
//                         L&apos;actu en vidéo
//                     </div>
//                     <p className="text-lg font-graphik leading-[1em] text-gray-300">Retrouvez tous nos reportages et analyses en format vidéo.</p>
//                     <button className="mt-3 w-full py-2 bg-white text-accent font-bold rounded text-md">
//                         VOIR TOUTES LES VIDÉOS
//                     </button>
//                 </div>
//             </div>
//         </div>
//     );
// };

// --- MAIN APP COMPONENT ---



const listContainer = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.05,
        },
    },
};

const listItem = {
    hidden: { opacity: 0, transform: "translateX(-16px)" },
    show: {
        opacity: 1,
        transform: "translateX(0px)",
        transition: { duration: 0.28, ease: [0.23, 1, 0.32, 1] as [number, number, number, number] },
    },
};

const THEME_OPTIONS = [
    { value: "light" as const, icon: Sun },
    { value: "dark" as const, icon: Moon },
    { value: "system" as const, icon: Monitor },
];

export const NavigationOverlay = ({ isOpen, onClose, locale }: { isOpen: boolean; onClose: () => void; locale: Locale }) => {
    const { theme, setTheme } = useThemeStore();
    const dict = getDictionary(locale);
    const router = useRouter();
    const [query, setQuery] = useState('');
    const itemLabel = (item: { label: string }) => dict.menu.labels[item.label] ?? item.label;
    const submitSearch = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const q = query.trim();
        router.push(q ? `/${locale}/recherche?q=${encodeURIComponent(q)}` : `/${locale}/recherche`);
        onClose();
    };
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ transform: "translateX(-100%)" }}
                    animate={{ transform: "translateX(0%)" }}
                    exit={{ transform: "translateX(-100%)" }}
                    transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] as [number, number, number, number] }}
                    className="fixed right-0 inset-0 -z-1 flex flex-col bg-white dark:bg-neutral-950 pt-13 lg:w-[500px]"
                >
                    <div className="flex-1 overflow-y-auto border-t border-border pl-4 lg:pl-10 p-6 pt-2 lg:pt-6 space-y-0">

                        {/* Recherche */}
                        <form
                            onSubmit={submitSearch}
                            role="search"
                            className="mb-6 flex items-center gap-2 border-b border-gray-100 dark:border-neutral-800 pb-4"
                        >
                            <label htmlFor="mobile-search-q" className="sr-only">
                                {dict.search.placeholder}
                            </label>
                            <div className="relative flex-1">
                                <Search
                                    size={18}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                    aria-hidden="true"
                                />
                                <input
                                    id="mobile-search-q"
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder={dict.search.placeholder}
                                    autoComplete="off"
                                    className="w-full rounded-lg border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 py-2 pl-10 pr-3 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue dark:focus-visible:ring-blue-400"
                                />
                            </div>
                            <button
                                type="submit"
                                aria-label={dict.search.submit}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-blue text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-95"
                            >
                                <Search size={18} aria-hidden="true" />
                            </button>
                        </form>

                        {/* Section 1 */}
                        <motion.nav
                            className="space-y-0"
                            variants={listContainer}
                            initial="hidden"
                            animate="show"
                        >
                            {MENU_ITEMS.map((item, idx) => (
                                <motion.div
                                    key={idx}
                                    className={`${item.isHeader ? "pt-2" : ""}`}
                                    variants={listItem}
                                >
                                    {item.isHeader ? (
                                        <h3 className="font-bold text-xl uppercase tracking-wider inline-block">
                                            {itemLabel(item)}
                                        </h3>
                                    ) : (
                                        <Link
                                            href={item.href ? localePath(locale, item.href) : "#"}
                                            className="flex items-center justify-between text-xl font-medium font-graphik text-gray-800 dark:text-gray-200 hover:text-red-600 dark:hover:text-red-400 transition-colors py-0 pb-1 border-b border-gray-100 dark:border-neutral-800 group"
                                        >
                                            <span>{itemLabel(item)}</span>
                                            <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </Link>
                                    )}
                                </motion.div>
                            ))}
                        </motion.nav>

                        {/* Section 2 */}
                        <motion.nav
                            className="space-y-0"
                            variants={listContainer}
                            initial="hidden"
                            animate="show"
                        >
                            {THEMES.map((item, idx) => (
                                <motion.div
                                    key={idx}
                                    className={`${item.isHeader ? "pt-4" : ""}`}
                                    variants={listItem}
                                >
                                    {item.isHeader ? (
                                        <h3 className="font-bold text-xl uppercase tracking-wider inline-block">
                                            {itemLabel(item)}
                                        </h3>
                                    ) : (
                                        <Link
                                            href={item.href ? localePath(locale, item.href) : "#"}
                                            className="flex items-center justify-between text-xl font-medium font-graphik text-gray-800 dark:text-gray-200 hover:text-red-600 dark:hover:text-red-400 transition-colors py-0 pb-1 border-b border-gray-100 dark:border-neutral-800 group"
                                        >
                                            <span>{itemLabel(item)}</span>
                                            <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </Link>
                                    )}
                                </motion.div>
                            ))}
                        </motion.nav>

                        {/* Apparence : clair / sombre / système */}
                        <motion.div
                            className="mt-8"
                            variants={listItem}
                            initial="hidden"
                            animate="show"
                        >
                            <h3 className="font-bold text-xl uppercase tracking-wider inline-block mb-3">
                                {dict.appearance.title}
                            </h3>
                            <div role="group" aria-label={dict.appearance.group} className="grid grid-cols-3 gap-2">
                                {THEME_OPTIONS.map((opt) => {
                                    const Icon = opt.icon;
                                    const active = theme === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setTheme(opt.value)}
                                            aria-pressed={active}
                                            className={`flex flex-col items-center gap-1.5 rounded-md border px-2 py-3 text-sm font-bold transition duration-150 ease-snappy active:scale-[0.97] ${
                                                active
                                                    ? "border-brand-blue bg-brand-blue text-white"
                                                    : "border-gray-200 text-gray-700 hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:text-gray-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
                                            }`}
                                        >
                                            <Icon className="w-5 h-5" aria-hidden="true" />
                                            {dict.appearance[opt.value]}
                                        </button>
                                    );
                                })}
                            </div>
                        </motion.div>

                        {/* Video Teaser */}
                        <motion.div
                            className="mt-8 bg-accent text-white p-4 rounded-lg"
                            initial={{ opacity: 0, transform: "translateY(12px)" }}
                            animate={{ opacity: 1, transform: "translateY(0px)" }}
                            transition={{ delay: 0.15, duration: 0.28, ease: [0.23, 1, 0.32, 1] as [number, number, number, number] }}
                        >
                            <div className="flex items-center gap-2 mb-2 text-white font-bold text-lg uppercase">
                                <PlayCircle className="w-5 h-5" />
                                {dict.menu.videoTeaserTitle}
                            </div>
                            <p className="text-lg font-graphik leading-[1em] text-gray-300">
                                {dict.menu.videoTeaserText}
                            </p>
                            <Link href={localePath(locale, "/rubrique/videos")} className="mt-3 block w-full py-2 bg-white text-accent font-bold rounded text-md text-center transition-transform duration-150 ease-snappy active:scale-[0.98]">
                                {dict.menu.seeAllVideos}
                            </Link>
                        </motion.div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};



export default function MenuMobile() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-gray-100 font-sans selection:bg-red-200 selection:text-red-900 pb-20">
            <div className="max-w-md mx-auto bg-white shadow-2xl min-h-screen relative overflow-hidden">

                <Header />

                <main>
                    <PurpleSection />
                    <div className="h-2 bg-gray-100"></div> {/* Spacer */}
                    <MagazineSection />
                </main>

                {/* MIDDLE BUTTON (Floating Action Button) */}
                <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-40">
                    <button
                        onClick={() => setIsMenuOpen(true)}
                        className="group flex items-center gap-3 bg-[#E2001A] text-white pl-5 pr-6 py-3 rounded-full shadow-xl hover:bg-red-700 hover:scale-105 transition-all duration-300 focus:ring-4 focus:ring-red-300"
                    >
                        <div className="flex flex-col items-center justify-center gap-[3px]">
                            <span className="block w-5 h-0.5 bg-white group-hover:w-6 transition-all"></span>
                            <span className="block w-5 h-0.5 bg-white"></span>
                            <span className="block w-5 h-0.5 bg-white group-hover:w-4 transition-all"></span>
                        </div>
                        <span className="font-black uppercase tracking-widest text-sm">Menu</span>
                    </button>
                </div>

                <NavigationOverlay isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} locale="fr" />

            </div>
        </div>
    );
}