import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { contInfo } from "@/lib/cont";
import { iesiCelelalte, saveEu, schimbaParola } from "@/lib/cont-actions";
import { CI, ContCaseta, ContShell, ContTitlu } from "@/components/cont/ContShell";
import { FormSimplu } from "@/components/cont/Formulare";
import { IC } from "@/components/cont/meniu";
import s from "@/components/cont/Cont.module.css";

export const metadata: Metadata = { title: "Setări", robots: { index: false, follow: false } };

export default async function SetariPage() {
  const user = await requireUser("/cont/setari");
  const info = await contInfo(user.company.id, user.id);
  const others = Math.max(0, info.sessions - 1);
  return (
    <ContShell user={user} on="setari">
      <ContTitlu title="Setări" sub="Contul tău și siguranța lui." />

      <ContCaseta title="Datele tale">
        <FormSimplu action={saveEu} submit="Salvează">
          <div className={s.fr}>
            <label htmlFor="s-name">Numele tău</label>
            <input id="s-name" name="name" className={s.in} defaultValue={user.name} autoComplete="name" maxLength={120} required />
          </div>
          <div className={s.fr}>
            <label htmlFor="s-phone">
              Telefon<small>pentru firmele cu care lucrezi</small>
            </label>
            <input id="s-phone" name="phone" className={s.in} defaultValue={user.phone} inputMode="tel" autoComplete="tel" maxLength={40} required />
          </div>
          <div className={s.fr}>
            <label htmlFor="s-email">
              E-mail<small>cu el intri în cont</small>
            </label>
            <input id="s-email" name="email" type="email" className={s.in} defaultValue={user.email} autoComplete="email" maxLength={160} required />
          </div>
        </FormSimplu>
      </ContCaseta>

      <ContCaseta title="Parola">
        <FormSimplu action={schimbaParola} submit="Schimbă parola" ghost clear>
          <div className={s.fr}>
            <label htmlFor="p-now">Parola de acum</label>
            <input id="p-now" name="current" type="password" className={s.in} autoComplete="current-password" required />
          </div>
          <div className={s.fr}>
            <label htmlFor="p-new">
              Parola nouă<small>cel puțin 8 caractere</small>
            </label>
            <div className={s.two}>
              <input id="p-new" name="next" type="password" className={s.in} autoComplete="new-password" minLength={8} required placeholder="Parola nouă" />
              <input name="again" type="password" className={s.in} autoComplete="new-password" minLength={8} required placeholder="Încă o dată" aria-label="Parola nouă, încă o dată" />
            </div>
          </div>
        </FormSimplu>
      </ContCaseta>

      <ContCaseta title="Unde ești intrat">
        <div className={s.dev}>
          <span className={s.di}>
            <CI d={IC.bifa} />
          </span>
          <div>
            <b>Aici</b>
            <small>dispozitivul de pe care citești acum</small>
          </div>
        </div>
        <div className={s.dev}>
          <span className={s.di}>
            <CI d={IC.scut} />
          </span>
          <div>
            <b>{others === 0 ? "Niciun alt dispozitiv" : others === 1 ? "Încă un dispozitiv" : `Încă ${others} dispozitive`}</b>
            <small>{others === 0 ? "Contul e deschis doar aici." : "Dacă nu le recunoști, ieși de pe ele și schimbă parola."}</small>
          </div>
          {others > 0 && (
            <form action={iesiCelelalte}>
              <button type="submit" className={`${s.btn} ${s.btnO}`}>
                Ieși de pe celelalte
              </button>
            </form>
          )}
        </div>
      </ContCaseta>

      <section className={s.card}>
        <div className={s.dev}>
          <span className={s.di}>
            <CI d={IC.notificari} />
          </span>
          <div>
            <b>Notificări</b>
            <small>Ce primești și unde: pe site, pe e-mail, pe telefon</small>
          </div>
          <Link href="/cont/notificari/setari" className={`${s.btn} ${s.btnO}`} style={{ marginLeft: "auto" }}>
            Deschide
          </Link>
        </div>
      </section>
    </ContShell>
  );
}
