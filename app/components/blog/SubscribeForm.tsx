"use client";

import React, { useId, useState } from 'react';
import { Loader2, Mail } from 'lucide-react';

export interface NewsletterLabels {
    emailLabel: string;
    emailPlaceholder: string;
    sending: string;
    success: string;
    errorInvalid: string;
    errorRate: string;
    errorGeneric: string;
}

interface SubscribeFormProps {
    locale: 'fr' | 'en';
    labels: NewsletterLabels;
    buttonLabel: string;
}

type Status = 'idle' | 'sending' | 'success' | 'invalid' | 'rate' | 'error';

/** Formulaire « S'abonner » : POST /api/newsletter/subscribe → Ghost Members (e-mail de confirmation). */
export const SubscribeForm: React.FC<SubscribeFormProps> = ({ locale, labels, buttonLabel }) => {
    const inputId = useId();
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<Status>('idle');

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (status === 'sending') return;
        const form = e.currentTarget;
        const honeypot = (form.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '';
        setStatus('sending');
        try {
            const res = await fetch('/api/newsletter/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, locale, website: honeypot }),
            });
            const data = (await res.json().catch(() => ({}))) as { ok?: boolean; code?: string };
            if (res.ok && data.ok) {
                setStatus('success');
                setEmail('');
            } else if (data.code === 'invalid') {
                setStatus('invalid');
            } else if (res.status === 429 || data.code === 'rate') {
                setStatus('rate');
            } else {
                setStatus('error');
            }
        } catch {
            setStatus('error');
        }
    };

    const message =
        status === 'success'
            ? labels.success
            : status === 'invalid'
              ? labels.errorInvalid
              : status === 'rate'
                ? labels.errorRate
                : status === 'error'
                  ? labels.errorGeneric
                  : '';

    return (
        <div className="w-full md:max-w-md">
            <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor={inputId} className="sr-only">
                    {labels.emailLabel}
                </label>
                <div className="relative min-w-0 flex-1">
                    <Mail
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        aria-hidden="true"
                    />
                    <input
                        id={inputId}
                        type="email"
                        name="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={labels.emailPlaceholder}
                        autoComplete="email"
                        disabled={status === 'sending'}
                        className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-gray-100 dark:focus-visible:ring-blue-400"
                    />
                </div>
                {/* Honeypot anti-robot (invisible pour les humains) */}
                <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                <button
                    type="submit"
                    disabled={status === 'sending'}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-bold text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-[0.97] disabled:opacity-60"
                >
                    {status === 'sending' && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
                    {status === 'sending' ? labels.sending : buttonLabel}
                </button>
            </form>
            <p
                role={status === 'success' ? 'status' : 'alert'}
                aria-live="polite"
                className={`mt-2 text-sm ${
                    status === 'success' ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                } ${message ? '' : 'hidden'}`}
            >
                {message}
            </p>
        </div>
    );
};
