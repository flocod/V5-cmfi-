import { NewsItem, VideoItem, CompilationItem, TickerItem, UrgentItem } from '../app/types';

// Images used from Picsum Photos for placeholders

export const HERO_DATA = {
    title: "40 jours de Croisade de Prière et de Jeune du 13 Oct au 21 Nov 2025",
    description: "La Communauté Missionnaire Chrétienne Internationale de Douala (CMCI Douala) vous convie à sa grande croisade de salut et de guérison, un rendez-vous spirituel unique placé sous le thème...",
    image: "https://picsum.photos/seed/hero1/1200/600",
    tag: "À LA UNE"
};

export const TICKER_DATA: TickerItem[] = [
    { time: "14h30", text: "Culte de prière ce soir à 18h" },
    { time: "12h15", text: "Nouveau témoignage : Marie raconte sa guérison" },
    { time: "09h00", text: "Formation des leaders ce samedi" },
    { time: "08h10", text: "Formation des leaders ce samedi" },
    { time: "07h20", text: "Formation des leaders ce samedi" },
];

export const SELECTION_DATA: NewsItem[] = [
    {
        id: '1',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'CAMPS BIBLIQUES INTERNATIONAUX DES AGNEAUX, DE LA FONDATION ET DES LEADERS KOUMÉ-BERTOUA...',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/sel1/600/400'
    },
    {
        id: '2',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'EuroMillions : pourquoi les gagnants ne doivent surtout pas se hâter pour placer leur argent',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/sel2/600/400'
    },
    {
        id: '3',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'JOUR 7: QUICONQUE VOUDRAIT EXPERIMENTER LA MAIN DE DIEU SE REND A NDOGSIMBI ...',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/sel3/600/400'
    }
];

export const VIDEO_DATA: VideoItem[] = [
    {
        id: 'v1',
        tag: 'Exclusif',
        title: '11 Fevrier: Festival de la Jeunesse de la Famille Nyamsi',
        image: 'https://picsum.photos/seed/vid1/600/400'
    },
    {
        id: 'v2',
        tag: 'Exclusif',
        title: 'Pique-nique de la Jeunesse de la Famille Fatele',
        image: 'https://picsum.photos/seed/vid2/600/400'
    },
    {
        id: 'v3',
        tag: 'Exclusif',
        title: 'DECOUVERTE CPH KOUME BERTOUA',
        image: 'https://picsum.photos/seed/vid3/600/400'
    }
];

export const YOUTH_MINISTRY_DATA: NewsItem[] = [
    {
        id: 'y1',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'CAMPS BIBLIQUES INTERNATIONAUX DES AGNEAUX...',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/youth1/600/400'
    },
    {
        id: 'y2',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'CAMP DE DOUALA 2024: A l\'appel du maitre je dis amen et je vis ma revolution',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/youth2/600/400'
    },
    {
        id: 'y3',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'JOUR 7: QUICONQUE VOUDRAIT EXPERIMENTER LA MAIN DE DIEU...',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/youth3/600/400'
    }
];

export const DEPARTMENTS = [
    "Ministère des Enfants",
    "Ministère Pastoral",
    "Ministère des jeunes",
    "Intercession et Prière des jeunes",
    "Évangélisation et Mission",
    "Suivi des Nouveaux Convertis",
    "Département des Finances"
];

export const COMPILATIONS_DATA: CompilationItem[] = [
    {
        id: 'c1',
        tag: 'Exclusif',
        title: '10 jours de croisade de guérison & de salut à Ndogsimbi',
        articleCount: 10,
        image: 'https://picsum.photos/seed/comp1/400/600'
    },
    {
        id: 'c2',
        tag: 'Exclusif',
        title: 'Pique-nique de la Jeunesse de la Famille Fatele',
        articleCount: 6,
        image: 'https://picsum.photos/seed/comp2/400/600'
    },
    {
        id: 'c3',
        tag: 'Exclusif',
        title: 'DECOUVERTE CPH KOUME BERTOUA',
        articleCount: 3,
        image: 'https://picsum.photos/seed/comp3/400/600'
    }
];

export const TESTIMONIALS_DATA: NewsItem[] = [
    {
        id: 't1',
        tag: 'Témoignage',
        tagColor: 'orange',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'Miraculeusement guérit d\'un cancer du sein après 03 années...',
        image: 'https://picsum.photos/seed/test1/500/500'
    },
    {
        id: 't2',
        tag: 'Témoignage',
        tagColor: 'orange',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'Une jeune fille de 20 ans revient à la vie après 35 min de mort',
        image: 'https://picsum.photos/seed/test2/500/500'
    },
    {
        id: 't3',
        tag: 'Témoignage',
        tagColor: 'orange',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'Elle obtient 18,57/20 au concours de polytechnique de Yaoundé',
        image: 'https://picsum.photos/seed/test3/500/500'
    }
];

export const HEALTH_DATA: NewsItem[] = [
    {
        id: 'h1',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'Les premiers vaccins à faire obligatoirement à un enfants de 0 à 4 ans',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/health1/600/400'
    },
    {
        id: 'h2',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'Attention à ne pas abuser des amandes et autres noix, alerte cette médecin',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/health2/600/400'
    },
    {
        id: 'h3',
        tag: 'Exclusif',
        tagColor: 'blue',
        date: 'Mardi 10 Octobre 2025, 12h30',
        title: 'Banane : quels sont les bienfaits de ce fruit ?',
        author: 'Par Hyasmine T',
        image: 'https://picsum.photos/seed/health3/600/400'
    }
];

export const URGENT_DATA: UrgentItem[] = [
    { id: 'u1', text: 'Comment connaitre le Seigneur JESUS CHRIST ?' },
    { id: 'u2', text: 'Etre remplit du Saint-Esprit maintenant' },
    { id: 'u3', text: 'L\'évangélisation et le gagnement des âmes pour Christ' },
];