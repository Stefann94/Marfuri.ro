"use client";

/* Vorbirea cu asistentul, comună chatului și navigării: microfonul din browser și citirea răspunsurilor (Azure, cu rezerva din browser). */

/* —— vorbirea din browser (Chrome, Edge, Safari): fără costuri, fără nimic instalat —— */
export type Recunoastere = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
export const recunoastere = (): (new () => Recunoastere) | undefined =>
  typeof window === "undefined" ? undefined : ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => Recunoastere) | undefined;

/** textul pentru citit cu voce: fără linkuri și semne de formatare */
export const deCitit = (t: string) => t.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_#`>]/g, "").replace(/\s+/g, " ").trim();

/**
 * vocea din browser: rezerva, când vocea Azure nu e pornită sau nu merge. Doar cu o voce românească:
 * fără ea (Brave și Chrome pe Windows nu au), browserul ar citi româna cu vocea engleză, aproape pe litere.
 */
function citesteBrowser(t: string, deLaCapat = true) {
  if (typeof speechSynthesis === "undefined" || !t) return;
  if (deLaCapat) speechSynthesis.cancel();
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().replace("_", "-").startsWith("ro"));
  if (!v) return;
  const u = new SpeechSynthesisUtterance(t);
  u.lang = "ro-RO";
  u.voice = v;
  speechSynthesis.speak(u);
}

/*
 * Un singur player pentru vocea Azure, „deblocat” din clicul omului (trimite, microfon, butonul de voce):
 * unele browsere (Brave, Safari) blochează sunetul pornit mai târziu, după ce vine răspunsul.
 */
const LINISTE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
let player: HTMLAudioElement | null = null;
export function deblocheazaSunetul() {
  if (typeof Audio === "undefined") return;
  if (!player) player = new Audio();
  if (!player.src || player.src === LINISTE || player.ended || player.paused) {
    player.src = LINISTE;
    player.play().catch(() => {});
  }
}

/*
 * Citirea pe propoziții: răspunsul se citește pe bucăți, pe măsură ce se scrie, ca vocea să înceapă repede.
 * Prima bucată se aude direct din ce trimite Azure (fără s-o aștepte întreagă), iar următoarele se pregătesc
 * cât se citește cea dinainte, ca să nu fie pauze între ele. „generatie” se schimbă la oprire: ce vine după se ignoră.
 */
type Bucata = { text: string; gata?: Promise<string | null> };
let coada: Bucata[] = [];
let canta = false;
/* cine vrea să știe când se citește (butonul de stop din chat) */
const ascultatori = new Set<(citeste: boolean) => void>();
function seteazaCanta(v: boolean) {
  if (canta === v) return;
  canta = v;
  ascultatori.forEach((f) => f(v));
}
export function urmaresteCitirea(f: (citeste: boolean) => void) {
  ascultatori.add(f);
  return () => {
    ascultatori.delete(f);
  };
}
let generatie = 0;
let faraAzure = false; // vocea Azure nu merge (nepornită, limită): restul se citește cu vocea din browser
const adresa = (t: string) => `/api/asistent/voce?t=${encodeURIComponent(t)}`;

function pregateste(b: Bucata) {
  b.gata ??= fetch(adresa(b.text))
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
    .then((bl) => URL.createObjectURL(bl))
    .catch(() => null);
}

async function urmatoarea(gen: number) {
  if (gen !== generatie) return;
  const b = coada.shift();
  if (!b) {
    seteazaCanta(false);
    return;
  }
  seteazaCanta(true);
  if (faraAzure) {
    citesteBrowser(b.text, false);
    return void urmatoarea(gen);
  }
  if (coada[0]) pregateste(coada[0]);
  // prima bucată (sau una nepregătită încă): se aude direct, pe măsură ce vine de la server
  const src = b.gata ? await b.gata : adresa(b.text);
  if (gen !== generatie) {
    if (src?.startsWith("blob:")) URL.revokeObjectURL(src);
    return;
  }
  const cadeLaBrowser = () => {
    faraAzure = true;
    citesteBrowser([b.text, ...coada.map((x) => x.text)].join(" "), false);
    coada = [];
    seteazaCanta(false);
  };
  if (!src) return cadeLaBrowser();
  player ??= new Audio();
  const a = player;
  a.onended = () => {
    if (src.startsWith("blob:")) URL.revokeObjectURL(src);
    void urmatoarea(gen);
  };
  a.onerror = () => gen === generatie && cadeLaBrowser();
  a.src = src;
  try {
    await a.play();
  } catch {
    if (gen === generatie) cadeLaBrowser();
  }
}

function adaugaInCoada(gen: number, t: string) {
  const text = deCitit(t);
  if (gen !== generatie || !/[\p{L}\p{N}]/u.test(text)) return;
  const b: Bucata = { text };
  // dacă se citește deja ceva, o pregătim de acum
  if (canta && !faraAzure) pregateste(b);
  coada.push(b);
  if (!canta) void urmatoarea(gen);
}

export function opresteVocea() {
  generatie++;
  for (const b of coada) void b.gata?.then((u) => u && URL.revokeObjectURL(u));
  coada = [];
  seteazaCanta(false);
  faraAzure = false;
  if (player && player.src !== LINISTE) {
    player.pause();
    if (player.src.startsWith("blob:")) URL.revokeObjectURL(player.src);
    player.src = LINISTE;
  }
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

/** Citește un răspuns care vine pe bucăți (chatul): adauga(textNou) pe măsură ce se scrie, apoi gata(). */
export function cititor() {
  opresteVocea();
  const gen = generatie;
  let rest = "";
  const scoate = (tot: boolean) => {
    // capăt de propoziție: . ! ? … urmat de spațiu, sau rând nou (nu „1.800”, unde după punct vine o cifră)
    for (let m = /[.!?…](?=\s)|\n/.exec(rest); m; m = /[.!?…](?=\s)|\n/.exec(rest)) {
      adaugaInCoada(gen, rest.slice(0, m.index + 1));
      rest = rest.slice(m.index + 1);
    }
    if (tot && rest.trim()) {
      adaugaInCoada(gen, rest);
      rest = "";
    }
  };
  return {
    adauga(t: string) {
      rest += t;
      scoate(false);
    },
    gata() {
      scoate(true);
    },
  };
}

/** Citește un text întreg (anunțurile navigării), tot pe propoziții. */
export function citeste(t: string) {
  const c = cititor();
  c.adauga(t);
  c.gata();
}
