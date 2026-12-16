import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Facebook, MessageCircle, Smartphone } from 'lucide-react';
import LogoName from '../LogoName';
import { FooterQuickLinks, type FooterColumn } from './FooterQuickLinks';
import { SubscribeForm } from './SubscribeForm';
import { localePath, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { RUBRIQUES, rubriqueLabel } from '@/lib/nav';

const PARTNERS: { label: string; labelEn?: string; href: string }[] = [
    { label: 'ZTF Ministry', href: 'https://www.ztfministry.org/' },
    { label: 'ZTF Books', href: 'https://www.ztfbooks.com/' },
    { label: 'BCC', href: 'http://www.bcc.ztfministry.org/' },
    { label: 'CMFI Radio', href: 'https://cmfiradio.org/' },
    { label: 'Téléchargements ZTF', labelEn: 'ZTF Downloads', href: 'https://download.ztfministry.org/' },
    { label: 'ZTF Children', href: 'https://children.ztfministry.org/' },
];

/**
 * Footer façon Le Parisien : sections à bordure épaisse (Services en grille),
 * liens rapides en 4 colonnes (repliables sur mobile), bande marque + réseaux,
 * bande application (PWA) et barre légale.
 */
export const Footer: React.FC<{ locale: Locale }> = ({ locale }) => {
    const dict = getDictionary(locale);
    const year = new Date().getFullYear();

    const aboutLabel = (frLabel: string) => (locale === 'en' ? dict.menu.labels[frLabel] ?? frLabel : frLabel);
    const partnerLabel = (p: { label: string; labelEn?: string }) => (locale === 'en' && p.labelEn ? p.labelEn : p.label);

    const services: { label: string; href: string; external?: boolean }[] = [
        { label: dict.boutique.title, href: `/${locale}/boutique` },
        { label: dict.endirect.title, href: `/${locale}/en-direct` },
        { label: rubriqueLabel(RUBRIQUES[1], locale), href: `/${locale}/rubrique/${RUBRIQUES[1].slug}` },
        { label: rubriqueLabel(RUBRIQUES[7], locale), href: `/${locale}/rubrique/${RUBRIQUES[7].slug}` },
        { label: rubriqueLabel(RUBRIQUES[2], locale), href: `/${locale}/rubrique/${RUBRIQUES[2].slug}` },
        { label: dict.footer.announceEvent, href: localePath(locale, '/page/nous-ecrire') },
        { label: 'CMFI Radio', href: 'https://cmfiradio.org/', external: true },
        { label: 'ZTF Books', href: 'https://www.ztfbooks.com/', external: true },
        { label: 'ZTF Ministry', href: 'https://www.ztfministry.org/', external: true },
    ];

    const columns: FooterColumn[] = [
        {
            title: dict.footer.navTitle,
            links: [
                ...RUBRIQUES.map((r) => ({ label: rubriqueLabel(r, locale), href: `/${locale}/rubrique/${r.slug}` })),
                { label: dict.endirect.title, href: `/${locale}/en-direct` },
            ],
        },
        {
            title: dict.footer.aboutColumn,
            links: [
                { label: aboutLabel('Notre Histoire'), href: localePath(locale, '/page/notre-histoire') },
                { label: aboutLabel('Notre Vision'), href: localePath(locale, '/page/notre-vision') },
                { label: aboutLabel('Notre But'), href: localePath(locale, '/page/notre-but') },
                { label: aboutLabel('Notre Mission'), href: localePath(locale, '/page/notre-mission') },
                { label: aboutLabel('Notre Ministère'), href: localePath(locale, '/page/notre-ministere') },
                { label: aboutLabel('Le Fondateur (ZTF)'), href: localePath(locale, '/page/le-fondateur') },
            ],
        },
        {
            title: dict.footer.infoTitle,
            links: [
                { label: dict.footer.about, href: localePath(locale, '/page/qui-sommes-nous') },
                { label: dict.footer.contact, href: localePath(locale, '/page/nous-ecrire') },
                { label: dict.footer.terms, href: localePath(locale, '/page/cgu') },
                { label: dict.footer.privacy, href: localePath(locale, '/page/politique-de-confidentialite') },
            ],
        },
        {
            title: dict.footer.partnersTitle,
            links: PARTNERS.map((p) => ({ label: partnerLabel(p), href: p.href, external: true })),
        },
    ];

    return (
        <footer className="mt-auto bg-background text-foreground">
            <div className="container mx-auto max-w-6xl px-4 pb-6 pt-10">
                {/* Services (grille 4 colonnes, bordure haute 2px comme Le Parisien) */}
                <section className="border-t-2 border-gray-900 pt-6 dark:border-gray-200">
                    <h2 className="mb-4 font-condensed text-xl font-bold md:text-2xl">{dict.footer.servicesTitle}</h2>
                    <ul className="grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-4">
                        {services.map((s) => {
                            const cls =
                                'inline-flex items-center gap-1 text-sm font-medium text-gray-800 transition-colors duration-150 hover:text-brand-blue dark:text-gray-200 dark:hover:text-blue-400';
                            return (
                                <li key={s.href} className="border-t border-gray-200 pt-3 dark:border-neutral-800">
                                    {s.external ? (
                                        <a href={s.href} target="_blank" rel="noopener noreferrer" className={cls}>
                                            {s.label}
                                            <ArrowUpRight size={14} className="text-brand-blue dark:text-blue-400" aria-hidden="true" />
                                        </a>
                                    ) : (
                                        <Link href={s.href} className={cls}>
                                            {s.label}
                                        </Link>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </section>

                {/* Liens rapides (4 colonnes, repliables sur mobile) */}
                <section className="mt-8">
                    <FooterQuickLinks
                        columns={columns}
                        labels={{ show: dict.footer.showLinks, hide: dict.footer.hideLinks }}
                    />
                </section>

                {/* Newsletter (inscription Ghost Members — e-mail de confirmation) */}
                <section
                    aria-labelledby="footer-newsletter-title"
                    className="mt-8 border-t border-gray-200 pt-5 dark:border-neutral-800"
                >
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div>
                            <h2 id="footer-newsletter-title" className="font-condensed text-xl font-bold">
                                {dict.footer.newsletterTitle}
                            </h2>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{dict.footer.newsletterText}</p>
                        </div>
                        <SubscribeForm
                            locale={locale}
                            labels={dict.newsletter}
                            buttonLabel={dict.footer.subscribe}
                        />
                    </div>
                </section>

                {/* Marque + réseaux */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-5 dark:border-neutral-800">
                    <div className="flex flex-wrap items-center gap-4">
                        <Link href={localePath(locale, '/')} aria-label={dict.header.backHome} className="inline-flex items-center">
                            <LogoName className="w-[9.5em] dark:brightness-0 dark:invert" />
                        </Link>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{dict.footer.tagline}</span>
                    </div>
                    <ul className="flex items-center gap-4 border-l border-gray-200 pl-4 dark:border-neutral-800">
                        <li>
                            <a
                                href="https://web.facebook.com/Rtvcdoual"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Facebook — RVC Douala"
                                className="text-gray-700 transition-opacity duration-150 hover:opacity-70 dark:text-gray-300"
                            >
                                <Facebook size={20} />
                            </a>
                        </li>
                        <li>
                            <a
                                href="https://wa.me/237677551174"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="WhatsApp"
                                className="text-gray-700 transition-opacity duration-150 hover:opacity-70 dark:text-gray-300"
                            >
                                <MessageCircle size={20} />
                            </a>
                        </li>
                    </ul>
                </div>

                {/* Application (PWA) */}
                <div className="mt-4 flex items-center gap-3 border-t border-gray-200 pt-4 text-sm text-gray-500 dark:border-neutral-800 dark:text-gray-400">
                    <Smartphone size={18} className="shrink-0" aria-hidden="true" />
                    <span>{dict.footer.pwaText}</span>
                </div>

                {/* Barre légale */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 py-4 text-xs text-gray-500 dark:border-neutral-800 dark:text-gray-400">
                    <div>
                        &copy; {year} {dict.footer.rights}
                    </div>
                    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
                        <li>
                            <Link href={localePath(locale, '/page/nous-ecrire')} className="transition-opacity duration-150 hover:opacity-70">
                                {dict.footer.contact}
                            </Link>
                        </li>
                        <li>
                            <Link href={localePath(locale, '/page/qui-sommes-nous')} className="transition-opacity duration-150 hover:opacity-70">
                                {dict.footer.about}
                            </Link>
                        </li>
                        <li>
                            <Link href={localePath(locale, '/page/cgu')} className="transition-opacity duration-150 hover:opacity-70">
                                {dict.footer.terms}
                            </Link>
                        </li>
                        <li>
                            <Link href={localePath(locale, '/page/politique-de-confidentialite')} className="transition-opacity duration-150 hover:opacity-70">
                                {dict.footer.privacy}
                            </Link>
                        </li>
                    </ul>
                </div>
            </div>
        </footer>
    );
};
