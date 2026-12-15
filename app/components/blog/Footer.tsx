import React from 'react';
import { Facebook, Twitter, Instagram, Youtube, MapPin, Phone, Mail, MessageCircle, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import LogoName from '../LogoName';
import { localePath, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

const PHONES = [
    { label: '(+237) 677 551 174', href: 'tel:+237677551174' },
    { label: '(+237) 696 427 343', href: 'tel:+237696427343' },
    { label: '(+237) 670 139 139', href: 'tel:+237697132706' },
    { label: '(+237) 699 139 139', href: 'tel:+237675897995' },
];

const EMAILS = ['contact@cmfidouala.com', 'leaderoffice@cmfidouala.com', 'websupport@cmfidouala.com'];

const PARTNERS: { label: string; labelEn?: string; href: string; logo: string; wide?: boolean }[] = [
    { label: 'ZTF Ministry', href: 'https://www.ztfministry.org/', logo: '/partners/cmfionline-clv2.png', wide: true },
    { label: 'ZTF Books', href: 'https://www.ztfbooks.com/', logo: '/partners/partner1.png' },
    { label: 'BCC', href: 'http://www.bcc.ztfministry.org/', logo: '/partners/partner2.png' },
    { label: 'CMFI Radio', href: 'https://cmfiradio.org/', logo: '/partners/partner3.png' },
    { label: 'Téléchargements ZTF', labelEn: 'ZTF Downloads', href: 'https://download.ztfministry.org/', logo: '/partners/partner4.png' },
    { label: 'ZTF Children', href: 'https://children.ztfministry.org/', logo: '/partners/partner6.png' },
];

export const Footer: React.FC<{ locale: Locale }> = ({ locale }) => {
    const dict = getDictionary(locale);
    const year = new Date().getFullYear();

    const NAV_LINKS = [
        { label: dict.footer.nav.home, href: localePath(locale, '/') },
        { label: dict.footer.nav.news, href: localePath(locale, '/rubrique/actualite') },
        { label: dict.footer.nav.videos, href: localePath(locale, '/rubrique/videos') },
        { label: dict.footer.nav.youth, href: localePath(locale, '/rubrique/mouvementdesjeunes') },
        { label: dict.footer.nav.departments, href: localePath(locale, '/#departements') },
    ];

    const INFO_LINKS = [
        { label: dict.footer.about, href: localePath(locale, '/page/qui-sommes-nous') },
        { label: dict.footer.contact, href: localePath(locale, '/page/nous-ecrire') },
        { label: dict.footer.terms, href: localePath(locale, '/page/cgu') },
    ];

    return (
        <footer className="bg-brand-blue text-white mt-auto">
            <div className="container mx-auto px-4 pt-12 pb-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">

                    {/* Marque + réseaux sociaux */}
                    <div>
                        <Link
                            href={localePath(locale, '/')}
                            aria-label={dict.header.backHome}
                            className="inline-block bg-white rounded-sm px-4 py-2 mb-4"
                        >
                            <LogoName className="w-[10em]" />
                        </Link>
                        <p className="text-sm text-blue-100 leading-relaxed mb-5">
                            {dict.footer.description}
                        </p>
                        <div className="flex items-center gap-4">
                            <a href="https://web.facebook.com/Rtvcdoual" target="_blank" rel="noopener noreferrer"
                               aria-label="Facebook — RVC Douala" className="text-blue-100 hover:text-white transition-colors">
                                <Facebook size={20} />
                            </a>
                            <a href="https://wa.me/237677551174" target="_blank" rel="noopener noreferrer"
                               aria-label="WhatsApp" className="text-blue-100 hover:text-white transition-colors">
                                <MessageCircle size={20} />
                            </a>
                            {/* Réseaux masqués pour l'instant : pas d'URL officielle fournie.
                            <a href="#" aria-label="Twitter" className="text-blue-100 hover:text-white transition-colors">
                                <Twitter size={20} />
                            </a>
                            <a href="#" aria-label="Instagram" className="text-blue-100 hover:text-white transition-colors">
                                <Instagram size={20} />
                            </a>
                            <a href="#" aria-label="YouTube" className="text-blue-100 hover:text-white transition-colors">
                                <Youtube size={20} />
                            </a>
                            */}
                        </div>
                    </div>

                    {/* Navigation + informations */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200 mb-4">{dict.footer.navTitle}</h3>
                        <ul className="space-y-2 text-sm">
                            {NAV_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link href={link.href} className="group inline-flex items-center gap-1.5 text-blue-50 hover:text-white transition-colors duration-150">
                                        <ChevronRight className="w-3.5 h-3.5 text-blue-300 transition-transform duration-150 ease-snappy group-hover:translate-x-0.5" aria-hidden="true" />
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>

                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200 mt-7 mb-4">{dict.footer.infoTitle}</h3>
                        <ul className="space-y-2 text-sm">
                            {INFO_LINKS.map((link) => (
                                <li key={link.href}>
                                    <Link href={link.href} className="group inline-flex items-center gap-1.5 text-blue-50 hover:text-white transition-colors duration-150">
                                        <ChevronRight className="w-3.5 h-3.5 text-blue-300 transition-transform duration-150 ease-snappy group-hover:translate-x-0.5" aria-hidden="true" />
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200 mb-4">{dict.footer.contactTitle}</h3>
                        <ul className="space-y-4 text-sm text-blue-50">
                            <li className="flex gap-2.5">
                                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-blue-300" aria-hidden="true" />
                                <span>
                                    {dict.footer.addressLine1}<br />
                                    {dict.footer.addressLine2}
                                </span>
                            </li>
                            <li className="flex gap-2.5">
                                <Phone className="w-4 h-4 mt-0.5 shrink-0 text-blue-300" aria-hidden="true" />
                                <div className="flex flex-col gap-1">
                                    {PHONES.map((phone) => (
                                        <a key={phone.href} href={phone.href} className="hover:text-white transition-colors">
                                            {phone.label}
                                        </a>
                                    ))}
                                    <a href="https://wa.me/237677551174" target="_blank" rel="noopener noreferrer"
                                       className="hover:text-white transition-colors">
                                        {dict.footer.whatsapp}
                                    </a>
                                </div>
                            </li>
                            <li className="flex gap-2.5">
                                <Mail className="w-4 h-4 mt-0.5 shrink-0 text-blue-300" aria-hidden="true" />
                                <div className="flex flex-col gap-1 break-all">
                                    {EMAILS.map((email) => (
                                        <a key={email} href={`mailto:${email}`} className="hover:text-white transition-colors">
                                            {email}
                                        </a>
                                    ))}
                                </div>
                            </li>
                        </ul>
                    </div>

                    {/* Partenaires + newsletter */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200 mb-4">{dict.footer.partnersTitle}</h3>
                        <div className="grid grid-cols-2 gap-3">
                            {PARTNERS.map((partner) => {
                                const partnerLabel = locale === 'en' && partner.labelEn ? partner.labelEn : partner.label;
                                return (
                                    <a
                                        key={partner.href}
                                        href={partner.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title={partnerLabel}
                                        className={`flex items-center justify-center bg-white rounded-sm px-2 ${partner.wide ? 'col-span-2 h-14 p-3' : 'h-14'}`}
                                    >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={partner.logo}
                                            alt={partnerLabel}
                                            className={partner.wide ? 'max-h-8 w-auto object-contain' : 'max-h-10 w-auto object-contain'}
                                        />
                                    </a>
                                );
                            })}
                        </div>

                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200 mt-7 mb-3">{dict.footer.newsletterTitle}</h3>
                        <p className="text-sm text-blue-100 mb-3">
                            {dict.footer.newsletterText}
                        </p>
                        <a
                            href="mailto:contact@cmfidouala.com?subject=Abonnement%20%C3%A0%20la%20newsletter"
                            className="inline-block bg-white text-brand-blue text-sm font-bold px-4 py-2 rounded-sm hover:bg-blue-50 transition-colors"
                        >
                            {dict.footer.subscribe}
                        </a>
                    </div>
                </div>

                <div className="mt-10 pt-6 border-t border-white/20 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-blue-100">
                    <div>
                        &copy; {year} {dict.footer.rights}
                    </div>
                    <div className="flex flex-wrap justify-center gap-6">
                        <Link href={localePath(locale, '/page/politique-de-confidentialite')} className="hover:text-white transition-colors">
                            {dict.footer.privacy}
                        </Link>
                        <Link href={localePath(locale, '/page/cgu')} className="hover:text-white transition-colors">
                            {dict.footer.terms}
                        </Link>
                        <Link href={localePath(locale, '/page/nous-ecrire')} className="hover:text-white transition-colors">
                            {dict.footer.contact}
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};
