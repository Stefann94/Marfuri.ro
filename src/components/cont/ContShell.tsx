import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/auth";
import { contInfo, type ContInfo } from "@/lib/cont";
import { getRef } from "@/lib/ref";
import { firmCover } from "@/lib/pozeFirme";
import { FirmAvatar } from "@/components/FirmAvatar";
import { GRUPE, IC, type ContCheie } from "./meniu";
import s from "./Cont.module.css";

export { CI } from "./Ic";
import { CI } from "./Ic";
import { DoarPC } from "@/components/DoarPC";

export const lunaAn = (d: Date) => d.toLocaleDateString("ro-RO", { month: "short", year: "numeric" });

/** Sus în coloană: coperta întunecată, poza, numele și verificarea. */
function Fisa({ user, info, kind }: { user: CurrentUser; info: ContInfo; kind: string }) {
  return (
    <div className={s.fisa}>
      <Image src={firmCover(user.company.name)} alt="" fill sizes="300px" className={s.fisaCov} />
      <div className={s.fisaIn}>
        <FirmAvatar name={user.company.name} size={76} ring="white" />
        <b>{user.company.name}</b>
        <small>
          {kind} · din {lunaAn(info.firm.createdAt)}
        </small>
        {user.company.verified ? (
          <span className={`${s.pill} ${s.pillOk}`}>
            <CI d={IC.bifa} size={13} />
            Verificată ANAF
          </span>
        ) : (
          <Link href="/cont/firma" className={s.pill}>
            <CI d={IC.atentie} size={13} />
            Neverificată
          </Link>
        )}
      </div>
    </div>
  );
}

/** Lista opțiunilor contului (PC: în coloana din stânga; telefon: pe pagina „Cont”). */
export function ContLista({ on, info, cls, tel }: { on?: ContCheie; info: ContInfo; cls: string; tel?: boolean }) {
  return (
    <nav className={cls} aria-label="Contul meu">
      {GRUPE.map((g) => (
        <div key={g.title}>
          <small>{g.title}</small>
          {g.items
            .filter((it) => !(tel && it.pc))
            .map((it) => (
            <Link key={it.key} href={tel && it.key === "panou" ? "/cont/panou" : it.href} className={on === it.key ? s.on : undefined} aria-current={on === it.key ? "page" : undefined}>
              <span className={s.mi}>
                <CI d={IC[it.key]} />
              </span>
              {it.label}
              {it.badge === "notificari" && info.unreadNotifications > 0 && <em>{info.unreadNotifications}</em>}
              {it.badge === "mesaje" && info.unreadMessages > 0 && <em>{info.unreadMessages}</em>}
              {it.soon && <i>curând</i>}
              <CI d={IC.sageata} size={16} className={s.ch} />
            </Link>
          ))}
        </div>
      ))}
      <form action="/cont/iesire" method="post">
        <button type="submit" className={s.out}>
          <span className={s.mi}>
            <CI d={IC.iesire} />
          </span>
          Ieși din cont
        </button>
      </form>
    </nav>
  );
}

/**
 * Paginile contului pe PC: în stânga fișa firmei și toate opțiunile, în dreapta pagina aleasă.
 * Pe telefon coloana lipsește: lista e pe pagina „Cont”, iar fiecare opțiune se deschide pe tot ecranul.
 */
export async function ContShell({ user, on, children }: { user: CurrentUser; on: ContCheie; children: ReactNode }) {
  const [info, ref] = await Promise.all([contInfo(user.company.id, user.id), getRef()]);
  return (
    <div className={s.page} data-fundal-cald>
      <div className={s.wrap}>
        <DoarPC>
        <aside className={`${s.side} t-pc`}>
          <Fisa user={user} info={info} kind={ref.kindLabel(info.firm.kind)} />
          <ContLista on={on} info={info} cls={s.menu} />
        </aside>
        </DoarPC>
        <div className={s.main}>{children}</div>
      </div>
    </div>
  );
}

/** Pagina „Cont” pe telefon: fișa firmei, scurtăturile și opțiunile pe grupe. */
export async function ContTelefon({ user }: { user: CurrentUser }) {
  const [info, ref] = await Promise.all([contInfo(user.company.id, user.id), getRef()]);
  return (
    <div className={`${s.tel} t-tel`}>
      <div className={s.telTop}>
        <FirmAvatar name={user.company.name} size={64} ring="white" />
        <div>
          <b>{user.company.name}</b>
          <small>
            {ref.kindLabel(info.firm.kind)} · din {lunaAn(info.firm.createdAt)}
          </small>
        </div>
      </div>
      <div className={s.telQuick}>
        <Link href="/cont/mesaje">
          <CI d={IC.mesaje} size={20} />
          Mesaje
          {info.unreadMessages > 0 && <em>{info.unreadMessages}</em>}
        </Link>
        <Link href="/cont/notificari">
          <CI d={IC.notificari} size={20} />
          Notificări
          {info.unreadNotifications > 0 && <em>{info.unreadNotifications}</em>}
        </Link>
        <Link href="/publica/marfa">
          <CI d={IC.publica} size={20} />
          Publică
        </Link>
      </div>
      {!user.company.verified && (
        <Link href="/cont/firma" className={s.telVer}>
          <CI d={IC.atentie} size={20} />
          <b>Neverificată la ANAF</b>
          <span>Vezi</span>
        </Link>
      )}
      <ContLista info={info} cls={s.telMenu} tel />
    </div>
  );
}

/** Banda roșie de sus a paginii din dreapta: „Contul meu › …”, titlul și un buton opțional. Prima casetă de după ea urcă peste ea. */
export function ContTitlu({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className={s.band}>
      <div>
        <span className={s.crumb}>Contul meu › {title}</span>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className={s.bandAct}>{children}</div>}
    </div>
  );
}

/** Caseta albă cu titlu (și buton în dreapta). */
export function ContCaseta({ title, right, children, id }: { icon?: string; title: string; right?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className={s.card} id={id}>
      <div className={s.cardH}>
        <h2>{title}</h2>
        {right && <div className={s.chR}>{right}</div>}
      </div>
      {children}
    </section>
  );
}
