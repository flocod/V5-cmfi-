"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play } from 'lucide-react';
import { useRadio } from '@/app/components/radio/RadioProvider';

export interface ListenPlayerLabels {
    label: string;
    play: string;
    pause: string;
    progress: string;
    error: string;
    loading: string;
}

interface ListenPlayerProps {
    src: string;
    labels: ListenPlayerLabels;
}

function formatTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
    const total = Math.floor(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Barre « Écouter l'article » : lit le MP3 généré côté serveur (/api/audio/...).
 * Coupe la radio RVC quand la lecture démarre, et se met en pause si la radio démarre.
 */
export const ListenPlayer: React.FC<ListenPlayerProps> = ({ src, labels }) => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const draggingRef = useRef(false);
    const attemptedRef = useRef(false);
    const { isPlaying: radioPlaying, stop: stopRadio } = useRadio();
    const [playing, setPlaying] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const [duration, setDuration] = useState(0);
    const [current, setCurrent] = useState(0);

    // La radio démarre → on met l'article en pause
    useEffect(() => {
        if (radioPlaying && audioRef.current && !audioRef.current.paused) {
            audioRef.current.pause();
        }
    }, [radioPlaying]);

    const toggle = useCallback(async () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (!audio.paused) {
            audio.pause();
            return;
        }
        attemptedRef.current = true;
        setError(false);
        if (radioPlaying) stopRadio();
        setLoading(true);
        try {
            if (audio.error) audio.load();
            await audio.play();
        } catch (e) {
            const name = (e as { name?: string } | null)?.name;
            if (name !== 'AbortError') setError(true); // AbortError = pause pendant le chargement
            setLoading(false);
        }
    }, [radioPlaying, stopRadio]);

    const onSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = Number(e.target.value);
        setCurrent(value);
        const audio = audioRef.current;
        if (audio && Number.isFinite(duration) && duration > 0) {
            try {
                audio.currentTime = value;
            } catch {
                /* ignoré */
            }
        }
    };

    const seekable = Number.isFinite(duration) && duration > 0;
    const value = seekable ? Math.min(current, duration) : 0;

    return (
        <div
            role="group"
            aria-label={labels.label}
            className="mb-8 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900 dark:bg-neutral-900"
        >
            <button
                type="button"
                onClick={toggle}
                aria-label={playing ? labels.pause : labels.play}
                aria-pressed={playing}
                aria-busy={loading}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white transition duration-150 ease-snappy hover:bg-blue-800 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900"
            >
                {loading ? (
                    <Loader2 className="animate-spin" size={18} aria-hidden="true" />
                ) : playing ? (
                    <Pause size={18} aria-hidden="true" />
                ) : (
                    <Play size={18} className="ml-0.5" aria-hidden="true" />
                )}
            </button>

            <div className="min-w-0 flex-1">
                <p className="font-condensed text-sm font-bold leading-tight text-gray-900 dark:text-gray-100">
                    {labels.label}
                </p>
                <div className="mt-1 flex items-center gap-3">
                    <input
                        type="range"
                        min={0}
                        max={seekable ? duration : 0}
                        step={0.1}
                        value={value}
                        onChange={onSeek}
                        onPointerDown={() => {
                            draggingRef.current = true;
                        }}
                        onPointerUp={() => {
                            draggingRef.current = false;
                        }}
                        onTouchStart={() => {
                            draggingRef.current = true;
                        }}
                        onTouchEnd={() => {
                            draggingRef.current = false;
                        }}
                        onBlur={() => {
                            draggingRef.current = false;
                        }}
                        disabled={!seekable}
                        aria-label={labels.progress}
                        aria-valuetext={`${formatTime(current)} / ${formatTime(duration)}`}
                        className="h-1.5 min-w-0 flex-1 cursor-pointer accent-brand-blue disabled:cursor-default disabled:opacity-60"
                    />
                    <span className="shrink-0 text-xs font-medium tabular-nums text-gray-500 dark:text-gray-400">
                        {formatTime(current)} / {formatTime(duration)}
                    </span>
                </div>
                {error && (
                    <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                        {labels.error}
                    </p>
                )}
            </div>

            <span className="sr-only" role="status">
                {loading ? labels.loading : ''}
            </span>

            <audio
                ref={audioRef}
                src={src}
                preload="metadata"
                onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (Number.isFinite(d)) setDuration(d);
                }}
                onDurationChange={(e) => {
                    const d = e.currentTarget.duration;
                    if (Number.isFinite(d)) setDuration(d);
                }}
                onTimeUpdate={(e) => {
                    if (!draggingRef.current) setCurrent(e.currentTarget.currentTime);
                }}
                onPlay={() => {
                    setPlaying(true);
                    setError(false);
                }}
                onPause={() => {
                    setPlaying(false);
                    setLoading(false);
                }}
                onPlaying={() => {
                    setPlaying(true);
                    setLoading(false);
                }}
                onWaiting={() => setLoading(true)}
                onCanPlay={() => setLoading(false)}
                onEnded={() => {
                    setPlaying(false);
                    setLoading(false);
                }}
                onError={() => {
                    setLoading(false);
                    setPlaying(false);
                    if (attemptedRef.current) setError(true);
                }}
            />
        </div>
    );
};
