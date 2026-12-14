/**
 * Stations RVC (Radio Voice of the Cross) diffusées en direct.
 * Flux RadioKing vérifiés (audio/mpeg, HTTPS).
 * Pour ajouter une radio : ajouter une entrée dans RADIO_STATIONS.
 */
export interface RadioStation {
    id: string;
    name: string;
    location: string;
    locationEn?: string;
    description: string;
    streamUrl: string;
    website?: string;
}

export const RADIO_STATIONS: RadioStation[] = [
    {
        id: 'rvc-koume',
        name: 'RVC Koumé',
        location: 'Koumé — siège CMFI',
        locationEn: 'Koumé — CMFI headquarters',
        description: 'Radio Voice of the Cross — station principale',
        streamUrl: 'https://listen.radioking.com/radio/232150/stream/275935',
        website: 'https://www.radioking.com/play/radio-voice-of-the-cross-rvc',
    },
    {
        id: 'rvc-yaounde',
        name: 'RVC Yaoundé',
        location: 'Yaoundé',
        description: 'Radio Voice of the Cross — Yaoundé',
        streamUrl: 'https://listen.radioking.com/radio/351811/stream/400894',
        website: 'https://play.radioking.io/rvc-yaounde1',
    },
    {
        id: 'rvc-gospel',
        name: 'RVC Gospel',
        location: 'Gospel Jamburée',
        description: 'Radio Voice of the Cross — Gospel',
        streamUrl: 'https://listen.radioking.com/radio/246430/stream/290635',
        website: 'https://www.radioking.com/play/gospel-jamburee',
    },
];
