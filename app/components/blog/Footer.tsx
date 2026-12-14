import React from 'react';
import { Facebook, Twitter, Instagram, Youtube, Music } from 'lucide-react';

export const Footer: React.FC = () => {
    return (
        <footer className="bg-white border-t pt-8 pb-8">
            <div className="container mx-auto px-4">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">

                    {/* Logo */}
                    <div className="flex flex-col leading-none">
                        <span className="text-xl font-black text-brand-blue tracking-tighter">CMCI</span>
                        <span className="text-[10px] font-bold text-gray-400 tracking-[0.2em] uppercase">Douala</span>
                    </div>

                    {/* Social Icons */}
                    <div className="flex items-center space-x-6">
                        <a href="#" className="text-gray-900 hover:text-brand-blue transition-colors"><Music size={20} /></a> {/* TikTok surrogate */}
                        <a href="#" className="text-gray-900 hover:text-brand-blue transition-colors"><Facebook size={20} /></a>
                        <a href="#" className="text-gray-900 hover:text-brand-blue transition-colors"><Twitter size={20} /></a>
                        <a href="#" className="text-gray-900 hover:text-brand-blue transition-colors"><Instagram size={20} /></a>
                        <a href="#" className="text-gray-900 hover:text-brand-blue transition-colors"><Youtube size={20} /></a>
                        <a href="#" className="text-gray-900 hover:text-brand-blue transition-colors"><span className="font-bold text-lg">G</span></a> {/* Google surrogate */}
                    </div>

                </div>

                <div className="mt-8 pt-8 border-t border-gray-100 flex flex-col md:flex-row justify-between items-center text-xs text-gray-500 font-medium">
                    <div className="mb-4 md:mb-0">
                        &copy; cmcidouala
                    </div>
                    <div className="flex flex-wrap justify-center gap-6">
                        <a href="/page/nous-ecrire" className="hover:text-gray-900">Nous écrire</a>
                        <a href="/page/qui-sommes-nous" className="hover:text-gray-900">Qui sommes nous ?</a>
                        <a href="/page/cgu" className="hover:text-gray-900">CGU</a>
                        <a href="/page/politique-de-confidentialite" className="hover:text-gray-900">Politique de confidentialité</a>
                    </div>
                </div>
            </div>
        </footer>
    );
};