/* Opțiunile contului: aceleași în coloana din stânga (PC) și în lista de pe telefon. */

export type ContCheie = "panou" | "mesaje" | "zona" | "notificari" | "firma" | "flota" | "evaluari" | "echipa" | "abonament" | "setari" | "ajutor";

export const IC = {
  panou: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  zona: "M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  notificari: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
  firma: "M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1",
  flota: "M1 4h14v11H1zM15 8h4l4 4v3h-8M5.5 18.5a2 2 0 1 0 0 .01M18.5 18.5a2 2 0 1 0 0 .01",
  evaluari: "m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z",
  echipa: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  abonament: "M2 5h20v14H2zM2 10h20",
  setari:
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .3-1.5-1.5.3-2-3-1-1 2h-2l-1-2-3 1 .3 2L5.7 7.3l-2-.3-1 3 2 1v2l-2 1 1 3 2-.3 1.5 1.5-.3 2 3 1 1-2h2l1 2 3-1-.3-2 1.5-1.5 2 .3 1-3-2-1z",
  ajutor: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01",
  iesire: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  mesaje: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  publica: "M12 5v14M5 12h14",
  sageata: "m9 18 6-6-6-6",
  atentie: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01",
  bifa: "M20 6 9 17l-5-5",
  lacat: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  creion: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  ochi: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  cauta: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3",
  telefon:
    "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z",
  calendar: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4",
  scut: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
};

export type ContItem = { key: ContCheie; href: string; label: string; soon?: boolean; badge?: "notificari" | "mesaje"; pc?: boolean };

export const GRUPE: { title: string; items: ContItem[] }[] = [
  {
    title: "Activitate",
    items: [
      { key: "panou", href: "/cont", label: "Panoul meu" },
      /* pe telefon „Mesaje” e deja în scurtăturile de sus */
      { key: "mesaje", href: "/cont/mesaje", label: "Mesaje", badge: "mesaje", pc: true },
      { key: "zona", href: "/cont/zona", label: "Zona și rutele mele" },
      { key: "notificari", href: "/cont/notificari", label: "Notificări", badge: "notificari" },
    ],
  },
  {
    title: "Firma",
    items: [
      { key: "firma", href: "/cont/firma", label: "Firma mea" },
      { key: "flota", href: "/cont/flota", label: "Flota mea", soon: true },
      { key: "evaluari", href: "/cont/evaluari", label: "Evaluări și incidente", soon: true },
      { key: "echipa", href: "/cont/echipa", label: "Echipa", soon: true },
    ],
  },
  {
    title: "Cont",
    items: [
      { key: "abonament", href: "/cont/abonament", label: "Abonament și facturi", soon: true },
      { key: "setari", href: "/cont/setari", label: "Setări" },
      { key: "ajutor", href: "/cont/ajutor", label: "Ajutor" },
    ],
  },
];
