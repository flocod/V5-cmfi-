/**
 * Types d'affichage du portail d'actualités CMFI Douala.
 * Les composants d'interface consomment ces modèles ; ils sont alimentés
 * par l'API Ghost via les adaptateurs de lib/ghost.ts.
 */

export interface NewsItem {
    id: string;
    title: string;
    image: string;
    tag: string;
    tagColor?: 'blue' | 'orange';
    date?: string;
    author?: string;
    href?: string;
}

export interface VideoItem {
    id: string;
    title: string;
    image: string;
    tag?: string;
    href?: string;
}

export interface CompilationItem {
    id: string;
    title: string;
    image: string;
    tag: string;
    articleCount: number;
    href?: string;
}

export interface TickerItem {
    time: string;
    text: string;
    href?: string;
}

export interface UrgentItem {
    id: string;
    text: string;
    href?: string;
}
