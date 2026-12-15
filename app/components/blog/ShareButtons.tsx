"use client";

import React, { useEffect, useState } from 'react';
import { Check, Copy, Facebook, Linkedin, MessageCircle, Share2, Twitter } from 'lucide-react';

interface ShareLabels {
    title: string;
    shareOn: string;
    copy: string;
    copied: string;
    native: string;
}

/**
 * Boutons de partage d'un article : Facebook, X (Twitter), WhatsApp, LinkedIn,
 * copie du lien et partage natif du navigateur/appareil (si disponible).
 * L'URL partagée est celle de la page réellement affichée (domaine courant + langue).
 */
export const ShareButtons: React.FC<{ title: string; labels: ShareLabels }> = ({ title, labels }) => {
    const [url, setUrl] = useState('');
    const [copied, setCopied] = useState(false);
    const [canNativeShare, setCanNativeShare] = useState(false);

    useEffect(() => {
        setUrl(window.location.href);
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            setCanNativeShare(true);
        }
    }, []);

    const enc = encodeURIComponent;

    const networks = url
        ? [
              {
                  key: 'facebook',
                  label: 'Facebook',
                  href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
                  Icon: Facebook,
              },
              {
                  key: 'x',
                  label: 'X (Twitter)',
                  href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`,
                  Icon: Twitter,
              },
              {
                  key: 'whatsapp',
                  label: 'WhatsApp',
                  href: `https://wa.me/?text=${enc(`${title} ${url}`)}`,
                  Icon: MessageCircle,
              },
              {
                  key: 'linkedin',
                  label: 'LinkedIn',
                  href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
                  Icon: Linkedin,
              },
          ]
        : [];

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(url || window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            /* presse-papiers indisponible */
        }
    };

    const handleNativeShare = async () => {
        try {
            await navigator.share({ title, url: url || window.location.href });
        } catch {
            /* partage annulé */
        }
    };

    const pill =
        'flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 dark:border-neutral-700 ' +
        'text-gray-700 dark:text-gray-300 text-xs font-bold transition duration-150 ease-snappy active:scale-[0.96] ' +
        'hover:border-brand-blue hover:text-brand-blue dark:hover:border-blue-400 dark:hover:text-blue-400';

    return (
        <div className="mt-10 pt-6 border-t border-gray-100 dark:border-neutral-800">
            <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                    {labels.title}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                    {networks.map(({ key, label, href, Icon }) => (
                        <a
                            key={key}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={labels.shareOn.replace('{network}', label)}
                            title={labels.shareOn.replace('{network}', label)}
                            className={pill}
                        >
                            <Icon className="w-4 h-4" aria-hidden="true" />
                            {label}
                        </a>
                    ))}
                    <button
                        type="button"
                        onClick={handleCopy}
                        aria-label={labels.copy}
                        title={labels.copy}
                        className={pill}
                    >
                        {copied ? (
                            <Check className="w-4 h-4 text-green-600 dark:text-green-400" aria-hidden="true" />
                        ) : (
                            <Copy className="w-4 h-4" aria-hidden="true" />
                        )}
                        {copied ? labels.copied : labels.copy}
                    </button>
                    {canNativeShare && (
                        <button
                            type="button"
                            onClick={handleNativeShare}
                            aria-label={labels.native}
                            className={pill}
                        >
                            <Share2 className="w-4 h-4" aria-hidden="true" />
                            {labels.native}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
