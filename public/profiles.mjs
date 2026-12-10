export const DAYS = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];

export const CAUSES = [
  'Ambiente', 'Animali', 'Cultura', 'Diritti', 'Educazione', 'Inclusione',
  'Povertà', 'Salute', 'Socialità', 'Solidarietà internazionale', 'Sport',
];

export const SKILLS = [
  'Accompagnamento', 'Ascolto', 'Attività creative', 'Comunicazione', 'Cucina',
  'Digitale', 'Insegnamento', 'Lavoro di squadra', 'Logistica', 'Organizzazione',
];

export const EMPTY_PROFILE = {
  availability: 'fixed', slots: [], hours: 2, period: 'week', licence: 'unknown',
  causes: [], skills: [], story: '',
};

export const PROFILES = {
  sabato: {
    ...EMPTY_PROFILE, name: 'Un sabato per l’ambiente',
    slots: [{ day: 5, start: '09:00', end: '12:00' }], licence: 'no',
    causes: ['Ambiente'], skills: ['Digitale'],
    story: 'Mi piacciono le iniziative di quartiere. So usare fogli di calcolo e posso raccogliere informazioni sui percorsi accessibili.',
  },
  ascolto: {
    ...EMPTY_PROFILE, name: 'Tempo per ascoltare',
    availability: 'flexible', hours: 5, causes: ['Socialità', 'Salute'], skills: ['Ascolto'],
    story: 'Mi piacerebbe ascoltare persone che si sentono sole. Sono disponibile a seguire un corso e a dare una mano in un progetto continuativo.',
  },
  doposcuola: {
    ...EMPTY_PROFILE, name: 'Un pomeriggio per il doposcuola',
    slots: [{ day: 2, start: '14:00', end: '18:00' }], hours: 3,
    causes: ['Educazione'], skills: ['Insegnamento'],
    story: 'Mi piace spiegare la matematica e ho fatto da tutor a ragazzi delle medie. Posso aiutare con i compiti o con esercizi di italiano.',
  },
};
