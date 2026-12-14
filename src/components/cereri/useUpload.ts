"use client";

import { useRef, useState } from "react";

export const MAX = 6;

/** O poză din formular: `id` apare după ce s-a salvat pe server. */
export type Photo = { key: string; url: string; id?: string; file?: File; error?: string };

const savedPhotos = (ids: string[]): Photo[] => ids.map((id) => ({ key: id, id, url: `/api/poze/${id}` }));

/** Micșorează poza în browser (cel mult 1600 px, JPEG). Redesenarea scoate și locația GPS din fișier. */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d");
    if (!g) throw new Error("canvas");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.8));
    if (!blob) throw new Error("canvas");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Pozele unui anunț: se urcă imediat ce sunt alese, una după alta. */
export function usePhotos(start: string[] = []) {
  const [list, setList] = useState<Photo[]>(() => savedPhotos(start));
  const queue = useRef(Promise.resolve());

  const patch = (key: string, p: Partial<Photo>) => setList((l) => l.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const upload = (key: string, file: File) => {
    queue.current = queue.current.then(async () => {
      let blob: Blob;
      try {
        blob = await shrink(file);
      } catch {
        return patch(key, { error: "Poza nu poate fi citită" });
      }
      try {
        const r = await fetch("/api/poze", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
        const j = (await r.json()) as { ok: boolean; id?: string; motiv?: string };
        patch(key, j.ok && j.id ? { id: j.id, file: undefined } : { error: j.motiv ?? "Poza nu s-a salvat" });
      } catch {
        patch(key, { error: "Nu s-a încărcat. Verifică internetul" });
      }
    });
  };

  return {
    list,
    ids: list.flatMap((p) => (p.id ? [p.id] : [])),
    /** încă se urcă ceva */
    busy: list.some((p) => !p.id && !p.error),
    failed: list.some((p) => p.error),
    add(files: FileList | null) {
      const fresh = [...(files ?? [])]
        .filter((f) => f.type.startsWith("image/"))
        .slice(0, MAX - list.length)
        .map((file) => ({ key: crypto.getRandomValues(new Uint32Array(2)).join("-"), url: URL.createObjectURL(file), file }));
      setList((l) => [...l, ...fresh]);
      for (const p of fresh) upload(p.key, p.file);
    },
    remove(p: Photo) {
      if (p.url.startsWith("blob:")) URL.revokeObjectURL(p.url);
      setList((l) => l.filter((x) => x.key !== p.key));
    },
    retry(p: Photo) {
      if (!p.file) return;
      patch(p.key, { error: undefined });
      upload(p.key, p.file);
    },
    /** alt camion din cont: pozele lui */
    reset: (ids: string[]) => setList(savedPhotos(ids)),
  };
}
export type Photos = ReturnType<typeof usePhotos>;
