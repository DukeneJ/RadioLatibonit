import type { Locale } from "@/lib/i18n";

type Text = Record<Locale, string>;

export const station = {
  name: "Radio Latibonit",
  slogan: "La Majuscule",
  frequency: 91.1,
  url: "https://radiolatibonit.com",
  stream: "https://polaris.nucast.co.uk:6553/stream",
  /** Flux plus léger (96–128 kbps) pour les connexions lentes ou comptées.
   *  Vide : tout le monde reçoit le flux principal, qui est à 320 kbps. */
  streamLow: "" as string,
  /** Adresse WHEP du serveur vidéo. Vide : la page « En direct » reste en audio seul. */
  video: { whep: "" as string },
  /**
   * Lancer le direct dès l'ouverture du site.
   *
   * Les navigateurs refusent le son tant que le visiteur n'a rien fait sur le
   * site : la tentative est alors abandonnée sans bruit et le bouton reste là.
   * Chrome la laisse passer aux habitués de la station, Safari et Firefox
   * presque jamais. Mettre false pour ne plus essayer du tout.
   */
  autoplay: true,
  phones: [
    { label: "+509 3785-1111", href: "tel:+50937851111" },
    { label: "+509 3508-7777", href: "tel:+50935087777" },
  ],
  /** Ligne de la direction, distincte de celle du studio. */
  direction: { label: "+509 3777-4994", href: "tel:+50937774994" },
  whatsapp: { label: "+509 3785-1111", number: "50937851111" },
  /** Adresse principale ; celle de Gmail reste en second recours. */
  email: "contact@radiolatibonit.com",
  emailAlt: "radiolatibonit@gmail.com",
  address: { street: "169, rue Louverture", city: "Saint-Marc", country: { fr: "Haïti", ht: "Ayiti", en: "Haiti" } as Text, postalCode: "HT4310" },
  facebook: "https://www.facebook.com/radiolatibonit",
  youtube: "https://www.youtube.com/@radiolatibonit911",
} as const;

export type Member = {
  name: string;
  role: Text;
  photo: string;
  /** Cadrage de la photo : object-position, et zoom facultatif */
  position?: string;
  zoom?: number;
  facebook?: string;
};

export const management: Member[] = [
  {
    name: "Jocelyn Ulysse",
    role: { fr: "Président-directeur général", ht: "Prezidan direktè jeneral", en: "President and CEO" },
    photo: "/images/jocelyn-ulysse.webp",
    position: "40% 4%",
    zoom: 1.35,
  },
  {
    name: "Mike Tholens Saint-Vil",
    role: { fr: "Superviseur", ht: "Sipèvizè", en: "Supervisor" },
    photo: "/images/mike-tholens-saint-vil.webp",
  },
];

export const hosts: Member[] = [
  {
    name: "Jean-Baptiste Sainmadieu",
    role: { fr: "Présentateur sportif", ht: "Prezantatè espò", en: "Sports presenter" },
    photo: "/images/jean-baptiste-sainmadieu.webp",
  },
  {
    name: "Yfeto Altidor",
    role: { fr: "Journaliste", ht: "Jounalis", en: "Journalist" },
    photo: "/images/yfeto-altidor.webp",
    zoom: 1.35,
  },
  {
    name: "Clyford Charles",
    role: { fr: "Présentateur musical", ht: "Prezantatè mizik", en: "Music presenter" },
    photo: "/images/clyford-charles.webp",
    zoom: 1.3,
    facebook: "https://www.facebook.com/DONFORDMIX/",
  },
  {
    name: "Médé Junior",
    role: { fr: "Journaliste", ht: "Jounalis", en: "Journalist" },
    photo: "/images/mede-junior.webp",
    zoom: 1.3,
  },
];
