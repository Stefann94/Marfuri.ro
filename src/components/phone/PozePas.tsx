"use client";

import { CameraIcon } from "@/components/cereri/Poze";
import { MAX, type Photos } from "@/components/cereri/useUpload";

/** Pasul „Ai poze?” din publicarea pe telefon: opțional, din galerie sau direct cu camera. */
export function PozePas({ photos }: { photos: Photos }) {
  const { list, add, remove, retry } = photos;
  const error = list.find((p) => p.error)?.error;
  return (
    <>
      <div className="t-foto">
        {list.map((p, i) => (
          <div key={p.key}>
            {/* eslint-disable-next-line @next/next/no-img-element -- poză abia aleasă (blob:), nu trece prin optimizare */}
            <img src={p.url} alt={`Poza ${i + 1}`} />
            {p.error ? (
              <button type="button" className="t-foto-st" onClick={() => retry(p)}>
                Încearcă din nou
              </button>
            ) : (
              !p.id && <span className="t-foto-st">Se încarcă…</span>
            )}
            <button type="button" className="t-foto-x" onClick={() => remove(p)} aria-label={`Scoate poza ${i + 1}`}>
              <i aria-hidden>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </i>
            </button>
          </div>
        ))}
        {list.length < MAX && (
          <label className={list.length ? undefined : "t-foto-gol"}>
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                add(e.target.files);
                e.target.value = "";
              }}
            />
            <CameraIcon size={26} />
            <b>{list.length ? "Mai adaugă" : "Adaugă poze"}</b>
            {!list.length && <small>din galerie sau cu camera</small>}
          </label>
        )}
      </div>
      {error && (
        <p role="alert" className="t-err">
          {error}. Încearcă din nou sau scoate poza.
        </p>
      )}
    </>
  );
}
