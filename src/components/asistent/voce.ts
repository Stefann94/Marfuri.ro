"use client";

/* Vorbirea cu asistentul, comună chatului și navigării: microfonul din browser și citirea răspunsurilor (Azure, cu rezerva din browser). */

/* —— vorbirea din browser (Chrome, Edge, Safari): fără costuri, fără nimic instalat —— */
export type Recunoastere = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort?(): void;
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
  urmaresteAdresa(v);
}

/* cât vorbește, verificăm adresa paginii: dacă s-a schimbat (link, meniu, înapoi/înainte, filtre), vocea tace (vezi laPaginaNoua) */
let ceas: ReturnType<typeof setInterval> | null = null;
let adresaPaginii = "";
function urmaresteAdresa(da: boolean) {
  if (typeof window === "undefined") return;
  if (!da) {
    if (ceas) clearInterval(ceas);
    ceas = null;
    return;
  }
  if (ceas) return;
  adresaPaginii = location.href;
  ceas = setInterval(() => {
    if (location.href === adresaPaginii) return;
    adresaPaginii = location.href;
    laPaginaNoua();
  }, 250);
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
  pestePaginaPanaLa = 0;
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

/**
 * Citește un text întreg, tot pe propoziții. Cu `pestePagina` (anunțul navigării cu AI: „Te duc la…”), vocea nu se oprește
 * la schimbarea paginii care urmează: e chiar anunțul paginii noi.
 */
export function citeste(t: string, opt?: { pestePagina?: boolean }) {
  const c = cititor();
  // câteva secunde: pagina nouă își mai poate schimba adresa după ce se deschide (de ex. Instrumente scoate „#…”)
  pestePaginaPanaLa = opt?.pestePagina ? Date.now() + 6000 : 0;
  c.adauga(t);
  c.gata();
}

/* ——— Când tace singură vocea: la orice schimbare a paginii (linkuri, meniu, înapoi/înainte, filtre: vezi urmaresteAdresa),
   cu excepția anunțului navigării, și când omul pleacă din tab. Restul cazurilor (chatul închis, butoanele din chat, scrisul, microfonul) sunt în ferestre. ——— */
let pestePaginaPanaLa = 0;
/** Se aude ceva acum (vocea Azure sau cea din browser)? Verificat direct, nu după semnale. */
export function vorbesteAcum() {
  if (canta || coada.length) return true;
  if (player && !player.paused && player.src !== LINISTE) return true;
  return typeof speechSynthesis !== "undefined" && speechSynthesis.speaking;
}
/** Oprește vocea dacă vorbește (de ex. când omul începe să scrie). */
export function opresteDacaVorbeste() {
  if (vorbesteAcum()) opresteVocea();
}
export function laPaginaNoua() {
  if (Date.now() < pestePaginaPanaLa) return;
  opresteDacaVorbeste();
}
if (typeof window !== "undefined" && !(window as unknown as { __voceUrmareste?: boolean }).__voceUrmareste) {
  (window as unknown as { __voceUrmareste?: boolean }).__voceUrmareste = true;
  // a schimbat tabul sau a minimizat browserul
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) opresteVocea();
  });
}

/* ——— Ascultarea: recunoașterea din browser acolo unde merge (Chrome, Edge, Safari: arată cuvintele pe loc),
   altfel înregistrarea trimisă la Azure (Brave, Firefox și orice browser fără recunoaștere). Dacă recunoașterea
   din browser cade (Brave o taie: eroarea „network”), trece singură pe Azure și ține minte pentru restul vizitei. ——— */

export type CodMicrofon = "not-allowed" | "service-not-allowed" | "network" | "audio-capture" | "no-speech" | "server" | "limita" | "fara-microfon";
export type Ascultator = {
  /** ce a spus până acum (doar cu recunoașterea din browser) */
  onSpus?(t: string): void;
  /** Azure: s-a oprit înregistrarea și se transformă în text */
  onTranscrie?(): void;
  onFinal(t: string): void;
  onEroare(cod: CodMicrofon): void;
};
export type Ascultare = { gata(): void; anuleaza(): void };

const CHEIE_AZURE = "asistent_mic_azure";
/** Poate asculta în acest browser (recunoaștere proprie sau măcar microfon, pentru Azure). */
export const poateAsculta = () => typeof window !== "undefined" && (!!recunoastere() || !!navigator.mediaDevices?.getUserMedia);
function folosesteAzure() {
  try {
    if (sessionStorage.getItem(CHEIE_AZURE)) return true;
  } catch {}
  return !recunoastere() || "brave" in navigator;
}

export function asculta(h: Ascultator): Ascultare {
  return folosesteAzure() ? ascultaAzure(h) : ascultaBrowser(h);
}

function ascultaBrowser(h: Ascultator): Ascultare {
  const R = recunoastere()!;
  const r = new R();
  r.lang = "ro-RO";
  r.interimResults = true;
  r.continuous = false;
  let spus = "";
  let eroare = "";
  let oprit = false;
  let azure: Ascultare | null = null;
  const treciPeAzure = () => {
    try {
      sessionStorage.setItem(CHEIE_AZURE, "1");
    } catch {}
    azure = ascultaAzure(h);
  };
  r.onresult = (e) => {
    let t = "";
    for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
    spus = t;
    h.onSpus?.(t);
  };
  r.onerror = (e) => {
    eroare = e.error;
  };
  r.onend = () => {
    if (oprit || azure) return;
    if (spus.trim()) return h.onFinal(spus);
    // browserul n-are serviciul de recunoaștere (de ex. Brave): ascultăm prin Azure
    if (eroare === "network" || eroare === "service-not-allowed") return treciPeAzure();
    h.onEroare((eroare || "no-speech") as CodMicrofon);
  };
  try {
    r.start();
  } catch {
    treciPeAzure();
  }
  return {
    gata: () => (azure ? azure.gata() : r.stop()),
    anuleaza: () => {
      oprit = true;
      azure?.anuleaza();
      if (r.abort) r.abort();
      else r.stop();
    },
  };
}

/** Înregistrează de la microfon până când omul tace (sau apasă „Gata”), apoi trimite la /api/asistent/auz. */
function ascultaAzure(h: Ascultator): Ascultare {
  let anulat = false;
  let cerutGata = false;
  let opreste = () => {
    cerutGata = true;
  };
  let renunta = () => {};
  void (async () => {
    let flux: MediaStream;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      if (anulat) return;
      const n = (e as { name?: string })?.name;
      return h.onEroare(n === "NotAllowedError" || n === "SecurityError" ? "not-allowed" : n === "NotFoundError" ? "audio-capture" : "fara-microfon");
    }
    if (anulat) return flux.getTracks().forEach((t) => t.stop());
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const sursa = ctx.createMediaStreamSource(flux);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const rata = ctx.sampleRate;
    const bucati: Float32Array[] = [];
    const PRAG = 0.012; // sub atât e liniște
    let aVorbit = false;
    let liniste = 0;
    let lungime = 0;
    let terminat = false;
    const termina = (trimite: boolean) => {
      if (terminat) return;
      terminat = true;
      proc.disconnect();
      sursa.disconnect();
      flux.getTracks().forEach((t) => t.stop());
      void ctx.close();
      if (!trimite || anulat) return;
      if (!aVorbit) return h.onEroare("no-speech");
      h.onTranscrie?.();
      fetch("/api/asistent/auz", { method: "POST", headers: { "content-type": "audio/wav" }, body: wav16k(bucati, lungime, rata) })
        .then(async (r) => {
          const j = (await r.json().catch(() => null)) as { text?: string } | null;
          if (anulat) return;
          if (r.status === 429) return h.onEroare("limita");
          if (!r.ok) return h.onEroare("server");
          if (j?.text) h.onFinal(j.text);
          else h.onEroare("no-speech");
        })
        .catch(() => !anulat && h.onEroare("server"));
    };
    proc.onaudioprocess = (e) => {
      if (terminat) return;
      const d = e.inputBuffer.getChannelData(0);
      bucati.push(new Float32Array(d));
      lungime += d.length;
      let s = 0;
      for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      if (Math.sqrt(s / d.length) > PRAG) {
        aVorbit = true;
        liniste = 0;
      } else if (aVorbit) liniste += d.length;
      if (aVorbit && liniste > rata * 1.3) termina(true); // s-a oprit din vorbit
      else if (!aVorbit && lungime > rata * 7) termina(true); // n-a spus nimic în 7 s
      else if (lungime > rata * 30) termina(true); // cel mult 30 s
    };
    sursa.connect(proc);
    proc.connect(ctx.destination);
    opreste = () => termina(true);
    renunta = () => termina(false);
    if (cerutGata) termina(true);
  })();
  return {
    gata: () => opreste(),
    anuleaza: () => {
      anulat = true;
      renunta();
    },
  };
}

/** Bucățile înregistrate → WAV 16 kHz, mono, 16 biți (formatul pe care îl primește Azure). */
function wav16k(bucati: Float32Array[], lungime: number, rata: number) {
  const tot = new Float32Array(lungime);
  let o = 0;
  for (const b of bucati) {
    tot.set(b, o);
    o += b.length;
  }
  const pas = rata / 16000;
  const n = Math.floor(lungime / pas);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const scrie = (p: number, s: string) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
  scrie(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  scrie(8, "WAVE");
  scrie(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true);
  v.setUint32(28, 32000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  scrie(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    // media eșantioanelor din intervalul fiecărui eșantion nou (coborârea la 16 kHz)
    const a = Math.floor(i * pas);
    const b = Math.max(a + 1, Math.floor((i + 1) * pas));
    let s = 0;
    for (let j = a; j < b && j < lungime; j++) s += tot[j];
    const x = Math.max(-1, Math.min(1, s / (b - a)));
    v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
