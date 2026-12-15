"use client";

import React, {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState,
    ReactNode,
} from 'react';
import { Play, Pause, Loader2, X, Volume2, VolumeX, Signal } from 'lucide-react';
import { RADIO_STATIONS, RadioStation } from '@/lib/radios';
import { t, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

interface RadioContextValue {
    panelOpen: boolean;
    togglePanel: () => void;
    closePanel: () => void;
    current: RadioStation | null;
    isPlaying: boolean;
    isLoading: boolean;
    error: string | null;
    playStation: (station: RadioStation) => void;
    togglePlay: () => void;
    stop: () => void;
}

const RadioContext = createContext<RadioContextValue | null>(null);

export function useRadio(): RadioContextValue {
    const ctx = useContext(RadioContext);
    if (!ctx) throw new Error('useRadio doit être utilisé dans <RadioProvider>');
    return ctx;
}

/**
 * Fournit le lecteur radio persistant du site.
 * Monté dans le layout racine : l'élément <audio> survit aux navigations
 * côté client (next/link), donc le son continue pendant la navigation.
 */
export function RadioProvider({ children, locale = 'fr' }: { children: ReactNode; locale?: Locale }) {
    const dict = getDictionary(locale);
    const audioRef = useRef<HTMLAudioElement>(null);
    const [panelOpen, setPanelOpen] = useState(false);
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [volume, setVolumeState] = useState(0.8);
    const [muted, setMuted] = useState(false);

    const current = useMemo(
        () => RADIO_STATIONS.find((s) => s.id === currentId) ?? null,
        [currentId],
    );

    const togglePanel = useCallback(() => setPanelOpen((v) => !v), []);
    const closePanel = useCallback(() => setPanelOpen(false), []);

    const playStation = useCallback(
        (station: RadioStation) => {
            const audio = audioRef.current;
            if (!audio) return;
            setPanelOpen(false);
            setError(null);

            if (station.id === currentId) {
                // même station : bascule lecture / pause
                if (audio.paused) {
                    setIsLoading(true);
                    audio.play().catch(() => {
                        setIsLoading(false);
                        setError('stream');
                    });
                } else {
                    audio.pause();
                }
                return;
            }

            setCurrentId(station.id);
            setIsLoading(true);
            setIsPlaying(false);
            audio.src = station.streamUrl;
            audio.load();
            audio.play().catch(() => {
                setIsLoading(false);
                setError('stream');
            });
        },
        [currentId],
    );

    const togglePlay = useCallback(() => {
        const audio = audioRef.current;
        if (!audio || !current) {
            setPanelOpen(true);
            return;
        }
        if (audio.paused) {
            setError(null);
            setIsLoading(true);
            audio.play().catch(() => {
                setIsLoading(false);
                setError('stream');
            });
        } else {
            audio.pause();
        }
    }, [current]);

    const stop = useCallback(() => {
        const audio = audioRef.current;
        if (audio) {
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
        }
        setCurrentId(null);
        setIsPlaying(false);
        setIsLoading(false);
        setError(null);
    }, []);

    const setVolume = useCallback((v: number) => {
        setVolumeState(v);
        if (audioRef.current) audioRef.current.volume = v;
    }, []);

    const toggleMute = useCallback(() => {
        setMuted((m) => {
            const next = !m;
            if (audioRef.current) audioRef.current.muted = next;
            return next;
        });
    }, []);

    const value: RadioContextValue = {
        panelOpen,
        togglePanel,
        closePanel,
        current,
        isPlaying,
        isLoading,
        error,
        playStation,
        togglePlay,
        stop,
    };

    return (
        <RadioContext.Provider value={value}>
            <div className={current ? 'pb-16' : ''}>{children}</div>

            {/* Élément audio unique, persistant entre les pages */}
            <audio
                ref={audioRef}
                preload="none"
                onPlaying={() => {
                    setIsPlaying(true);
                    setIsLoading(false);
                    setError(null);
                }}
                onPause={() => setIsPlaying(false)}
                onWaiting={() => setIsLoading(true)}
                onLoadStart={() => setIsLoading(true)}
                onStalled={() => setIsLoading(true)}
                onError={() => {
                    setIsLoading(false);
                    setIsPlaying(false);
                    if (currentId) setError('stream');
                }}
            />

            {/* Panneau de choix des radios */}
            {panelOpen && (
                <>
                    <div
                        className="fixed inset-0 z-40 bg-black/20 cmfi-backdrop"
                        onClick={closePanel}
                        aria-hidden="true"
                    />
                    <div
                        role="dialog"
                        aria-label={dict.radio.panelTitle}
                        className="fixed right-4 top-16 z-50 w-[330px] max-w-[calc(100vw-2rem)] bg-white dark:bg-neutral-900 rounded-lg shadow-2xl border border-gray-100 dark:border-neutral-800 overflow-hidden cmfi-pop"
                    >
                        <div className="bg-brand-blue text-white px-4 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold uppercase tracking-wide text-sm">
                                <Signal size={16} aria-hidden="true" />
                                {dict.radio.panelTitle}
                            </div>
                            <button
                                type="button"
                                onClick={closePanel}
                                aria-label={dict.radio.closePanel}
                                className="text-blue-100 hover:text-white transition duration-150 ease-snappy active:scale-90"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <ul className="divide-y divide-gray-100 dark:divide-neutral-800">
                            {RADIO_STATIONS.map((station) => {
                                const active = current?.id === station.id;
                                return (
                                    <li key={station.id}>
                                        <button
                                            type="button"
                                            onClick={() => playStation(station)}
                                            aria-pressed={active && isPlaying}
                                            className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition duration-150 ease-snappy active:scale-[0.99] ${active ? 'bg-blue-50 dark:bg-blue-950/60' : 'hover:bg-gray-50 dark:hover:bg-neutral-800'}`}
                                        >
                                            <span className="flex items-center gap-3 min-w-0">
                                                <span
                                                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${active ? 'bg-brand-blue text-white' : 'bg-blue-50 text-brand-blue dark:bg-neutral-800 dark:text-blue-400'}`}
                                                >
                                                    {active && isLoading ? (
                                                        <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                                                    ) : active && isPlaying ? (
                                                        <Pause size={16} aria-hidden="true" />
                                                    ) : (
                                                        <Play size={16} className="ml-0.5" aria-hidden="true" />
                                                    )}
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="block font-bold text-sm text-gray-900 dark:text-gray-100 truncate">
                                                        {station.name}
                                                    </span>
                                                    <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">
                                                        {locale === 'en' && station.locationEn ? station.locationEn : station.location}
                                                    </span>
                                                </span>
                                            </span>
                                            {active && isPlaying && (
                                                <span className="flex items-center gap-1 text-[10px] font-bold text-brand-red uppercase shrink-0">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" aria-hidden="true" />
                                                    {dict.radio.live}
                                                </span>
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        <p className="px-4 py-2 text-[11px] text-gray-400 border-t border-gray-100 dark:border-neutral-800">
                            {dict.radio.continues}
                        </p>
                    </div>
                </>
            )}

            {/* Lecteur collant en bas */}
            {current && (
                <div className="fixed bottom-0 left-0 right-0 z-50 bg-brand-blue text-white shadow-[0_-4px_20px_rgba(0,0,0,0.25)]">
                    <div className="container mx-auto px-4 h-16 flex items-center gap-3">
                        <button
                            type="button"
                            onClick={togglePlay}
                            aria-label={isPlaying ? dict.radio.pause : dict.radio.play}
                            className="w-10 h-10 rounded-full bg-white text-brand-blue flex items-center justify-center hover:scale-105 active:scale-95 transition-transform duration-150 ease-snappy shrink-0"
                        >
                            {isLoading ? (
                                <Loader2 className="animate-spin" size={18} aria-hidden="true" />
                            ) : isPlaying ? (
                                <Pause size={18} aria-hidden="true" />
                            ) : (
                                <Play size={18} className="ml-0.5" aria-hidden="true" />
                            )}
                        </button>

                        <div className="min-w-0 flex-1">
                            {error ? (
                                <div className="flex items-center gap-2 text-xs font-medium text-red-200">
                                    {t(dict.radio.errorHint, { error: dict.radio.error })}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${isPlaying ? 'bg-brand-red animate-pulse' : 'bg-blue-300'}`}
                                        aria-hidden="true"
                                    />
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
                                        {isPlaying ? dict.radio.live : dict.radio.paused}
                                    </span>
                                </div>
                            )}
                            <div className="font-bold text-sm md:text-base truncate">
                                {current.name}
                                <span className="font-normal text-blue-200 text-xs md:text-sm"> — {current.location}</span>
                            </div>
                        </div>

                        <div className="hidden md:flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={toggleMute}
                                aria-label={muted ? dict.radio.unmute : dict.radio.mute}
                                className="text-blue-100 hover:text-white transition duration-150 ease-snappy active:scale-90"
                            >
                                {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                            </button>
                            <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.05}
                                value={muted ? 0 : volume}
                                onChange={(e) => {
                                    if (muted) toggleMute();
                                    setVolume(parseFloat(e.target.value));
                                }}
                                aria-label={dict.radio.volume}
                                className="w-24 accent-white"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={stop}
                            aria-label={dict.radio.stop}
                            className="text-blue-100 hover:text-white transition duration-150 ease-snappy active:scale-90 ml-1 shrink-0"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>
            )}
        </RadioContext.Provider>
    );
}
