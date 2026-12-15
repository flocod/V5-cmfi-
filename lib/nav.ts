import type { Locale } from './i18n/config';

export interface NavRubrique {
    slug: string;
    fr: string;
    en: string;
}

/** Rubriques affichées dans la navigation principale (tags Ghost existants). */
export const RUBRIQUES: NavRubrique[] = [
    { slug: 'actualite', fr: 'Actualité', en: 'News' },
    { slug: 'enseignements', fr: 'Enseignements', en: 'Teachings' },
    { slug: 'mouvementdesjeunes', fr: 'Jeunesse', en: 'Youth' },
    { slug: 'familles', fr: 'Familles', en: 'Families' },
    { slug: 'evangelisation', fr: 'Évangélisation', en: 'Evangelism' },
    { slug: 'rhema', fr: 'Rhema', en: 'Rhema' },
    { slug: 'phase3', fr: 'Phase 3', en: 'Phase 3' },
    { slug: 'videos', fr: 'Vidéos', en: 'Videos' },
];

export function rubriqueLabel(r: NavRubrique, locale: Locale): string {
    return locale === 'en' ? r.en : r.fr;
}
