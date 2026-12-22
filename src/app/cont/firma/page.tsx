import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { contInfo } from "@/lib/cont";
import { saveContact, saveFirma } from "@/lib/cont-actions";
import { getRef } from "@/lib/ref";
import { fmtInt } from "@/lib/format";
import { CI, ContShell, ContTitlu, lunaAn } from "@/components/cont/ContShell";
import { FirmAvatar } from "@/components/FirmAvatar";
import { firmCover } from "@/lib/pozeFirme";
import { CasetaEditabila, Descriere } from "@/components/cont/Formulare";
import { IC } from "@/components/cont/meniu";
import s from "@/components/cont/Cont.module.css";

export const metadata: Metadata = { title: "Firma mea", robots: { index: false, follow: false } };

const Gol = ({ t = "nu e completat" }: { t?: string }) => <span className={s.gol}>{t}</span>;

export default async function FirmaPage() {
  const user = await requireUser("/cont/firma");
  const [info, ref] = await Promise.all([contInfo(user.company.id, user.id), getRef()]);
  const f = info.firm;
  const c = user.company;
  return (
    <ContShell user={user} on="firma">
      <ContTitlu title="Firma mea" sub="Așa te văd celelalte firme pe pagina ta și în anunțuri.">
        <Link href={`/firme/${c.slug}`} className={`${s.btn} ${s.btnO}`}>
          <CI d={IC.ochi} size={17} />
          Vezi pagina publică
        </Link>
      </ContTitlu>

      <div className={s.stats}>
        <div>
          <span className={s.si}>
            <CI d={IC.panou} size={20} />
          </span>
          <div>
            <b>{fmtInt(info.activeAds)}</b>
            <small>anunțuri active</small>
          </div>
        </div>
        <div>
          <span className={`${s.si} ${s.siV}`}>
            <CI d={IC.bifa} size={20} />
          </span>
          <div>
            <b>{fmtInt(info.accepted)}</b>
            <small>curse acceptate</small>
          </div>
        </div>
        <div>
          <span className={`${s.si} ${s.siK}`}>
            <CI d={IC.mesaje} size={20} />
          </span>
          <div>
            <b>{fmtInt(info.conversations)}</b>
            <small>conversații</small>
          </div>
        </div>
        <div>
          <span className={`${s.si} ${s.siK}`}>
            <CI d={IC.calendar} size={20} />
          </span>
          <div>
            <b>{lunaAn(f.createdAt)}</b>
            <small>pe Mărfuri.ro din</small>
          </div>
        </div>
      </div>

      {c.verified ? (
        <div className={`${s.warn} ${s.ok}`}>
          <span className={s.wi}>
            <CI d={IC.scut} />
          </span>
          <div>
            <b>Firmă verificată la ANAF</b>
            <small>Pe pagina ta și în anunțuri apare bifa verde.</small>
          </div>
        </div>
      ) : (
        <div className={s.warn}>
          <span className={s.wi}>
            <CI d={IC.atentie} />
          </span>
          <div>
            <b>Firma nu e încă verificată la ANAF</b>
            <small>Verificăm după CUI. Firmele verificate primesc bifa verde și mai multe mesaje.</small>
          </div>
        </div>
      )}

      <div className={s.grid}>
        <div>
      <CasetaEditabila
        icon={IC.firma}
        title="Datele firmei"
        action={saveFirma}
        view={
          <dl className={s.rows}>
            <dt>Numele firmei</dt>
            <dd>
              {c.name}
              <span className={s.lock}>
                <CI d={IC.lacat} size={13} />
                de la ANAF
              </span>
            </dd>
            <dt>CUI · Nr. Reg. Com.</dt>
            <dd>{[c.vatCode, f.regNumber].filter(Boolean).join(" · ") || <Gol />}</dd>
            <dt>Tipul firmei</dt>
            <dd>{ref.kindLabel(f.kind)}</dd>
            <dt>Sediul</dt>
            <dd>
              {f.city}
              {f.address && <small>{f.address}</small>}
            </dd>
            <dt>Camioane</dt>
            <dd>{f.fleetSize != null ? fmtInt(f.fleetSize) : <Gol />}</dd>
            <dt>Descriere</dt>
            <dd className={s.txt}>{f.description || <Gol t="nu e scrisă; apare sus, pe pagina firmei" />}</dd>
          </dl>
        }
      >
        <div className={s.fr}>
          <span>Numele firmei</span>
          <div className={s.locked}>
            <CI d={IC.lacat} size={16} />
            {c.name}
            <span>de la ANAF</span>
          </div>
        </div>
        <div className={s.fr}>
          <span>CUI și Nr. Reg. Com.</span>
          <div className={s.two}>
            <div className={s.locked}>
              <CI d={IC.lacat} size={16} />
              {c.vatCode ?? "—"}
            </div>
            <div className={s.locked}>
              <CI d={IC.lacat} size={16} />
              {f.regNumber ?? "—"}
            </div>
          </div>
        </div>
        <div className={s.fr}>
          <label htmlFor="f-kind">Tipul firmei</label>
          <div className={s.two}>
            <select id="f-kind" name="kind" className={s.in} defaultValue={f.kind}>
              {ref.kinds.map((k) => (
                <option key={k.code} value={k.code}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className={s.fr}>
          <label htmlFor="f-city">
            Sediul<small>orașul și adresa</small>
          </label>
          <div className={s.two}>
            <input id="f-city" name="city" className={s.in} defaultValue={f.city} maxLength={80} required autoComplete="address-level2" />
            <input name="address" className={s.in} defaultValue={f.address ?? ""} maxLength={200} placeholder="Strada și numărul" aria-label="Adresa" autoComplete="street-address" />
          </div>
        </div>
        <div className={s.fr}>
          <label htmlFor="f-fleet">Câte camioane aveți</label>
          <div className={s.two}>
            <input id="f-fleet" name="fleetSize" className={s.in} defaultValue={f.fleetSize ?? ""} inputMode="numeric" pattern="[0-9]*" maxLength={5} placeholder="ex. 12" />
          </div>
        </div>
        <div className={s.fr}>
          <label>
            Descriere<small>Ce transportați, pe ce rute, de câți ani.</small>
          </label>
          <div>
            <Descriere defaultValue={f.description ?? ""} />
          </div>
        </div>
      </CasetaEditabila>

      <CasetaEditabila
        icon={IC.mesaje}
        title="Contact"
        action={saveContact}
        view={
          <dl className={s.rows}>
            <dt>Telefon</dt>
            <dd>{f.phone || <Gol />}</dd>
            <dt>E-mail</dt>
            <dd>{f.email || <Gol />}</dd>
            <dt>Site</dt>
            <dd>{f.website ? f.website.replace(/^https?:\/\//, "") : <Gol />}</dd>
          </dl>
        }
      >
        <div className={s.fr}>
          <label htmlFor="c-phone">Telefon</label>
          <input id="c-phone" name="phone" className={s.in} defaultValue={f.phone ?? ""} inputMode="tel" autoComplete="tel" maxLength={40} />
        </div>
        <div className={s.fr}>
          <label htmlFor="c-email">E-mail</label>
          <input id="c-email" name="email" type="email" className={s.in} defaultValue={f.email ?? ""} autoComplete="email" maxLength={160} />
        </div>
        <div className={s.fr}>
          <label htmlFor="c-web">
            Site<small>opțional</small>
          </label>
          <input id="c-web" name="website" className={s.in} defaultValue={f.website ?? ""} placeholder="www.firma.ro" inputMode="url" maxLength={200} />
        </div>
      </CasetaEditabila>
        </div>
        <section className={`${s.card} ${s.dark}`}>
          <div className={s.cardH}>
            <h2>Așa te văd ceilalți</h2>
          </div>
          <div className={s.pv}>
            <Image src={firmCover(c.name)} alt="" fill sizes="400px" className="object-cover" />
            <FirmAvatar name={c.name} size={66} ring="white" className={s.pvAv} />
          </div>
          <div className={s.pvb}>
            <b>{c.name}</b>
            <p className={s.pvM}>
              {ref.kindLabel(f.kind)} · {f.city}
            </p>
            <p className={s.pvD}>{f.description || <i>Fără descriere încă. Scrie ce transportați și pe ce rute; apare sus, pe pagina firmei.</i>}</p>
          </div>
          <Link href={`/firme/${c.slug}`} className={s.pvLink}>
            <CI d={IC.ochi} size={17} />
            Deschide pagina firmei
            <CI d={IC.sageata} size={16} className={s.ch} />
          </Link>
        </section>
      </div>
    </ContShell>
  );
}
