import { DoarPC } from "@/components/DoarPC";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight, Ban, Clock, Bell, Book, Box, Building, Calc, Card, Chat, CheckCircle, ChevronDown, Doc, Fuel, Gear, Grid, Help, LogOut, Paste, Phone, Pin, Plus, RouteIcon, Shield, Star, Truck, User, Users, Wrench,
} from "@/components/icons";
import { AuthLink } from "./AuthLink";
import { Dropdown, NavLink } from "./NavClient";
import sc from "./Scurtaturi.module.css";
import { navFont, navItem, navItemIdle } from "./styles";
import { PhoneHeader, PhoneTabs } from "@/components/phone/PhoneNav";
import { loadsOf, trucksOf } from "@/components/phone/ui";
import { Logo } from "@/components/brand/Logo";
import { initials } from "@/lib/auth";
import { SITE } from "@/lib/site";

export type NavNotification = { id: string; title: string; text: string; href: string; when: string; unread: boolean; kind: "load" | "offer" | "doc" | "rating" };
export type NavUser = { name: string; company: string; initials: string; verified: boolean; unreadMessages: number; notifications: NavNotification[] };

const TOOLS = [
  { href: "/instrumente#ldm", title: "Calculator LDM și paleți", text: "Câți metri de podea ocupă marfa", icon: Box },
  { href: "/instrumente#cursa", title: "Calculator de cursă", text: "Km, motorină, cât ceri pe cursă", icon: Calc },
  { href: "/instrumente#preturi", title: "Prețuri medii pe rute", text: "Cât se plătește acum pe o rută", icon: RouteIcon },
  { href: "/instrumente#restrictii", title: "Restricții de circulație", text: "Weekendul și sărbătorile din Europa", icon: Ban },
  { href: "/instrumente#curs", title: "Motorină și curs BNR", text: "Prețuri pe țări, lei ↔ euro", icon: Fuel },
  { href: "/instrumente#vama", title: "Cozi la vamă", text: "Cât stai la ieșirea din țară", icon: Clock },
  { href: "/instrumente#formulare", title: "Formulare", text: "CMR, comandă, adeverință șofer", icon: Doc },
];

const ACCOUNT = [
  { href: "/cont", label: "Panoul meu", icon: Grid },
  { href: "/cont/zona", label: "Zona și rutele mele", icon: Pin },
  { href: "/cont/firma", label: "Firma mea (fișa de încredere)", icon: Building },
  { href: "/cont/flota", label: "Flota mea", icon: Truck },
  { href: "/cont/notificari", label: "Notificări", icon: Bell },
  { href: "/cont/evaluari", label: "Evaluări și incidente", icon: Star },
  { href: "/cont/echipa", label: "Echipa", icon: Users },
  { href: "/cont/abonament", label: "Abonament și facturi", icon: Card },
  { href: "/cont/setari", label: "Setări", icon: Gear },
  { href: "/cont/ajutor", label: "Ajutor", icon: Help },
];

const iconBtn = "relative flex size-11 items-center justify-center rounded-xl text-graphite transition-colors hover:bg-slate-100";

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
      {n > 9 ? "9+" : n}
    </span>
  );
}

/** Rând de meniu cu linie roșie la hover: niciun rând nu e marcat dinainte; sub mouse apar linia din stânga, titlul roșu și săgeata. */
/* compact: rânduri mai scunde (meniul „Instrumente”, cu multe unelte) */
function LineRow({ href, icon, title, text, compact }: { href: string; icon: ReactNode; title: string; text?: string; compact?: boolean }) {
  return (
    <Link
      href={href}
      className={`group/row flex items-center border-t border-[#EFEFF1] px-5 ${compact ? "gap-3 py-2.5" : "gap-3.5 py-3.5"} transition-[background-color,box-shadow] hover:bg-[#FAFAFA] hover:shadow-[inset_3px_0_0_#C8201A] focus-visible:bg-[#FAFAFA] focus-visible:shadow-[inset_3px_0_0_#C8201A] focus-visible:outline-none`}
    >
      <span className={`flex shrink-0 items-center justify-center bg-[#F4F4F5] text-graphite ${compact ? "size-[34px] [&_svg]:size-[18px]" : "size-[42px]"}`}>{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`${compact ? "text-[15px]" : "text-[16px]"} leading-tight font-bold text-ink transition-colors group-hover/row:text-brand-600 group-focus-visible/row:text-brand-600`}>{title}</span>
        {text && <span className={`mt-0.5 leading-snug text-muted ${compact ? "text-[13px]" : "text-[14px]"}`}>{text}</span>}
      </span>
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className="shrink-0 -translate-x-1.5 text-brand-600 opacity-0 transition group-hover/row:translate-x-0 group-hover/row:opacity-100 group-focus-visible/row:translate-x-0 group-focus-visible/row:opacity-100"
      >
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </Link>
  );
}

/** Legătura roșie din subsolul unui meniu. */
const footLink = "inline-flex items-center gap-1.5 font-bold text-brand-600 hover:text-brand-700";

function ToolsMenu() {
  return (
    <Dropdown
      href="/instrumente"
      buttonClass={`group ${navItem} ${navItemIdle} cursor-pointer aria-expanded:text-brand-600`}
      trigger={
        <>
          <Wrench width={24} height={24} strokeWidth={2.4} className="shrink-0 @min-[1280px]:@max-[1440px]:size-[21px]" />
          Instrumente
          <ChevronDown strokeWidth={2.6} className="transition-transform group-aria-expanded:rotate-180" />
        </>
      }
      title="Instrumente"
      meta={`${TOOLS.length} unelte`}
      width={390}
      footer={
        <Link href="/ghiduri" className={`${footLink} w-full justify-between text-[15px] whitespace-nowrap`}>
          <span className="flex items-center gap-2">
            <Book width={19} height={19} />
            Ghiduri pentru transportatori și expeditori
          </span>
          <ArrowRight width={18} height={18} />
        </Link>
      }
    >
      {TOOLS.map((t) => (
        <LineRow key={t.href} href={t.href} icon={<t.icon />} title={t.title} text={t.text} compact />
      ))}
    </Dropdown>
  );
}

function PublishMenu({ loggedIn }: { loggedIn: boolean }) {
  return (
    <Dropdown
      align="right"
      buttonClass={`group relative flex min-h-[42px] cursor-pointer items-center px-5 @min-[1280px]:@max-[1440px]:px-4 text-[17px] ${navFont} whitespace-nowrap text-white`}
      trigger={
        <>
          {/* singurul buton din bară: rotunjit, cu „+” în față */}
          <span aria-hidden className="absolute inset-0 rounded-[10px] bg-brand-600 transition-colors group-hover:bg-[#A8180F] group-aria-expanded:bg-[#A8180F]" />
          <span className="relative flex items-center gap-2">
            <Plus width={17} height={17} strokeWidth={2.6} />
            Publică
            {/* săgeata meniului doar unde e loc: sub 1600 px, cu „+” și contul, rândul n-ar mai încăpea */}
            {loggedIn && <ChevronDown className="@min-[1280px]:@max-[1600px]:hidden" />}
          </span>
        </>
      }
      title={loggedIn ? "Ce publici?" : "Ce vrei să publici?"}
      width={loggedIn ? 380 : 420}
      panelClass={loggedIn ? "" : "p-3"}
    >
      {loggedIn ? (
        <>
          <LineRow href="/publica/marfa" icon={<Box />} title="Publică marfă" text="În 3 pași, cu previzualizare" />
          <LineRow href="/publica/camion" icon={<Truck />} title="Anunță camion liber" text="Din flota ta, se republică automat" />
          <LineRow href="/publica/whatsapp" icon={<Paste />} title="Lipește din WhatsApp" text="Lipești textul, formularul se completează singur" />
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <Link href="/publica/marfa" className="flex items-center gap-3.5 rounded-xl border-[1.5px] border-brand-600 bg-[#FFF8F7] p-3.5 hover:bg-brand-50">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-[#DC2A21] to-[#B8190F] text-white"><Box width={24} height={24} /></span>
            <span><span className="block text-[15px] font-bold text-ink">Am marfă de transportat</span><span className="text-[13px] text-muted">Transportatorii o văd și o pot accepta</span></span>
          </Link>
          <Link href="/publica/camion" className="flex items-center gap-3.5 rounded-xl border-[1.5px] border-line p-3.5 hover:border-[#D4D4D8] hover:bg-[#FAFAFA]">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-graphite text-white"><Truck width={24} height={24} /></span>
            <span><span className="block text-[15px] font-bold text-ink">Am camion liber</span><span className="text-[13px] text-muted">Firmele cu marfă îl văd și îl pot accepta</span></span>
          </Link>
          <p className="mx-1.5 mt-1 text-[13px] text-muted">Ca să publici, ai nevoie de un cont.</p>
        </div>
      )}
    </Dropdown>
  );
}

const NOTIF_ICON = { load: Box, offer: Chat, doc: Doc, rating: Star } as const;

function NotificationsMenu({ user }: { user: NavUser }) {
  const unread = user.notifications.filter((n) => n.unread).length;
  return (
    <Dropdown
      align="right"
      label={`Notificări${unread ? `, ${unread} noi` : ""}`}
      buttonClass={iconBtn}
      openClass="bg-brand-100 text-brand-600"
      trigger={<><Bell width={22} height={22} /><Badge n={unread} /></>}
      title="Notificări"
      meta={unread ? `${unread} ${unread === 1 ? "nouă" : "noi"}` : undefined}
      width={400}
      footer={
        <>
          <Link href="/cont/notificari" className={footLink}>
            Vezi toate <ArrowRight width={16} height={16} />
          </Link>
          {unread > 0 && (
            <form action="/cont/notificari-citite" method="post">
              <button type="submit" className="cursor-pointer font-semibold text-muted hover:text-ink">
                Marchează tot ca citit
              </button>
            </form>
          )}
        </>
      }
    >
      {user.notifications.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted">Nu ai notificări noi.</p>
      ) : (
        // lista mai scundă, cu scroll: antetul și butoanele de jos rămân mereu la vedere
        <div className="max-h-[min(340px,calc(100dvh-240px))] overflow-y-auto overscroll-contain">
        {user.notifications.map((n) => {
          const Icon = NOTIF_ICON[n.kind];
          return (
            <Link
              key={n.id}
              href={n.href}
              className={`relative flex gap-3 border-b border-[#E4E4E7] px-5 py-3 last:border-b-0 hover:bg-[#F4F4F5] ${n.unread ? "bg-[#FBECEB]" : ""}`}
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-[6px] ${
                  n.kind === "load" ? "bg-brand-600 text-white" : "bg-[#F4F4F5] text-ink"
                }`}
              >
                <Icon width={19} height={19} />
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-sm font-bold text-ink">{n.title}</span>
                <span className="text-[13px] text-muted">{n.text}</span>
                <span className="mt-0.5 text-xs text-[#9AA0A8]">{n.when}</span>
              </span>
            </Link>
          );
        })}
        </div>
      )}
    </Dropdown>
  );
}

function AccountMenu({ user }: { user: NavUser }) {
  return (
    <Dropdown
      align="right"
      label="Contul meu"
      buttonClass="mr-1.5 ml-1.5 flex min-h-[42px] items-center gap-1 rounded-[4px] p-1 pr-3 text-graphite shadow-[inset_0_0_0_1.5px_#C9C9CE] transition hover:bg-[#FFF8F7] hover:shadow-[inset_0_0_0_1.5px_var(--color-brand-600)]"
      openClass="border-brand-600 bg-[#FFF8F7]"
      trigger={<><span className="flex size-[34px] items-center justify-center rounded-[3px] bg-graphite text-[13px] font-extrabold text-white">{initials(user.name)}</span><span className={`ml-1.5 max-w-[110px] truncate text-[17px] ${navFont} text-ink @min-[1024px]:@max-[1280px]:max-w-[190px] @min-[1440px]:max-w-[130px] @min-[1600px]:max-w-[220px]`}>{user.name}</span><ChevronDown /></>}
      title="Contul meu"
      meta={user.company}
      width={540}
      panelClass="p-2"
    >
      <div className="mb-1.5 flex items-center gap-3 border-b border-line px-3 pt-2 pb-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[4px] bg-graphite font-extrabold text-white">{user.initials}</span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-bold">{user.company}</span>
          {user.verified ? (
            <span className="flex items-center gap-1 text-xs font-bold text-[#157F3B]">
              <Shield width={14} height={14} />
              Verificată ANAF
            </span>
          ) : (
            <span className="text-xs font-semibold text-muted">Neverificată încă la ANAF</span>
          )}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-1 gap-y-0.5">
        {ACCOUNT.map((a, i) => (
          <Link
            key={a.href}
            href={a.href}
            className={`flex min-h-[46px] items-center gap-3 rounded-[6px] px-3 py-2 text-[15.5px] leading-tight font-semibold text-ink hover:bg-[#F4F4F5] ${i === 0 ? "bg-[#F4F4F5]" : ""}`}
          >
            <a.icon width={20} height={20} className={`shrink-0 ${i === 0 ? "text-brand-600" : "text-muted"}`} />
            {a.label}
          </Link>
        ))}
        {/* ultimul, pe rândul lui */}
        <form action="/cont/iesire" method="post" className="col-span-2 flex border-t border-line pt-0.5">
          <button type="submit" className="flex min-h-[46px] w-full cursor-pointer items-center gap-3 rounded-[6px] px-3 py-2 text-[15.5px] font-semibold text-brand-700 hover:bg-[#FBECEB]">
            <LogOut width={20} height={20} className="shrink-0" />
            Ieși din cont
          </button>
        </form>
      </div>
    </Dropdown>
  );
}

/** Banda de sus: pe scurt, de ce poți avea încredere. */
function TrustStrip({ loads, trucks }: { loads?: number; trucks?: number }) {
  const item = "flex items-center gap-2 whitespace-nowrap";
  const ic = { width: 18, height: 18, className: "text-[#7FD39A]" };
  return (
    <div data-scalare className="@container t-pc bg-[#23272E] text-[14.5px] font-medium text-[#E3E6EA]">
      <div className="flex h-[38px] items-center gap-6 px-(--margine)">
        <span className={item}>
          <Shield {...ic} />
          Verificare la ANAF
        </span>
        {loads ? (
          <span className={item}>
            <Box {...ic} />
            <span>
              <b className="font-extrabold text-white">{loadsOf(loads)}</b> {loads === 1 ? "activă" : "active"}
            </span>
          </span>
        ) : null}
        {trucks ? (
          <span className={`${item} @max-[1024px]:hidden`}>
            <Truck {...ic} />
            <span>
              <b className="font-extrabold text-white">{trucksOf(trucks)}</b> {trucks === 1 ? "liber" : "libere"}
            </span>
          </span>
        ) : null}
        {SITE.phone && (
          <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} aria-label={`Sună-ne la ${SITE.phone}`} className={`${item} ml-auto text-[16px] font-bold text-white underline-offset-4 hover:underline`}>
            <Phone {...ic} />
            {SITE.phone}
          </a>
        )}
        <Link href="/#intrebari" className={`${SITE.phone ? "" : "ml-auto "}font-semibold text-white underline-offset-4 hover:underline`}>
          Întrebări
        </Link>
      </div>
    </div>
  );
}

/**
 * Fundalul tablei cu sigla (de la 1280 px): alb până la 20 px de jos, apoi colțurile rotunjite (16 px) desenate vectorial,
 * cu albul și dunga roșie în același desen. Dunga are 4 px pe verticală peste tot și urcă pe curbe până în margine,
 * iar marginea exterioară e una singură, roșie: nu se mai vede alb sau gri pe lângă ea.
 */
function TablaJos() {
  // colțul din dreapta (16 × 20): sus alb, dedesubt dunga roșie dintre două arce de 16 px, decalate cu 4 px
  const colt = (
    <svg viewBox="0 0 16 20" width="16" height="20" className="block shrink-0">
      <path d="M0 0H16A16 16 0 0 1 0 16Z" fill="#fff" />
      <path d="M16 0A16 16 0 0 1 0 16V20A16 16 0 0 0 16 4Z" fill="#C8201A" />
    </svg>
  );
  return (
    <span aria-hidden className="absolute inset-0 -z-[5] hidden flex-col @min-[1280px]:flex">
      <span className="flex-1 bg-white" />
      {/* linia gri de pe laterale: de sub bară până unde încep curbele */}
      <span className="absolute inset-x-0 top-[72px] bottom-[20px] shadow-[1px_0_0_#DCDCE0,-1px_0_0_#DCDCE0]" />
      <span className="flex h-[20px]">
        <span className="-scale-x-100">{colt}</span>
        <span className="flex-1 bg-[linear-gradient(#fff_0_16px,#C8201A_16px_20px)]" />
        {colt}
      </span>
    </span>
  );
}

/** Scurtăturile de sub navbar (PC, de la 1280 px): contul la un clic pentru cine e intrat, primii pași pentru vizitatori. */
const SCURTATURI_CONT = [
  { href: "/cont/panou", label: "Cererile mele", icon: Box },
  { href: "/cont/notificari?f=oferte", label: "Oferte și acceptări", icon: CheckCircle },
  { href: "/cont/notificari?f=rute", label: "Marfă pe rutele mele", icon: RouteIcon },
  { href: "/cont/zona", label: "Zona și rutele mele", icon: Pin },
  { href: "/cont/firma", label: "Firma mea", icon: Building },
  // abonamentele nu sunt încă active: toate conturile sunt pe Gratuit
  { href: "/preturi", label: "Planul meu: Gratuit", icon: Card },
];
const SCURTATURI_VIZITATOR = [
  { href: "/#cum", label: "Cum funcționează", icon: Help },
  { href: "/preturi", label: "Planuri", icon: Card },
  { href: "/firme", label: "Verifică o firmă", icon: Shield },
  { href: "/publica/whatsapp", label: "Lipește din WhatsApp", icon: Paste },
  { href: "/cont/inregistrare", label: "Fă-ți cont gratuit", icon: User },
];

function Scurtaturi({ sticky, loggedIn }: { sticky: boolean; loggedIn: boolean }) {
  // lipită sub navbar (72 px), ca la scroll să rămână tot antetul la fel; tabla siglei (z-40, din navbar) stă peste ea
  return (
    <div data-scalare className={`@container t-pc ${sticky ? "sticky top-[72px] z-30" : ""}`}>
      <nav aria-label="Scurtături" className={sc.wrap}>
        {(loggedIn ? SCURTATURI_CONT : SCURTATURI_VIZITATOR).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={sc.item}>
            <Icon width={16} height={16} strokeWidth={1.9} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Bara principală: logo-ul, opțiunile, contul și butonul „Publică”. */
export function SiteHeader({ user, loads, trucks, sticky = true }: { user: NavUser | null; loads?: number; trucks?: number; sticky?: boolean }) {
  const unreadNotif = user?.notifications.filter((n) => n.unread).length ?? 0;
  // iconițele au culoarea textului: grafit de obicei, roșii la pagina deschisă și sub mouse
  const ic = { width: 24, height: 24, strokeWidth: 2.4, className: "shrink-0 @min-[1280px]:@max-[1440px]:size-[21px]" };

  return (
    <>
      <DoarPC>
        <TrustStrip loads={loads} trucks={trucks} />
      </DoarPC>
      {sticky && (
        <PhoneHeader
          user={user ? { company: user.company, initials: user.initials, verified: user.verified, messages: user.unreadMessages, notifications: unreadNotif } : null}
          loads={loads}
          trucks={trucks}
          logo={<Logo className="t-logo" />}
        />
      )}
      <DoarPC>
      <header data-scalare className={`@container t-pc ${sticky ? "sticky top-0" : "relative"} z-40 overflow-x-clip bg-white shadow-[0_1px_0_rgb(20_22_26/0.06),0_14px_30px_-22px_rgb(20_22_26/0.45)]`}>
        <div data-rand className="relative z-10 flex h-[72px] items-center gap-4 px-(--margine) @min-[1440px]:gap-5 @min-[1600px]:gap-7">
          {/* De la 1280 px sigla stă pe o tablă: aceeași bucată albă cu bara, care coboară sub ea (ca plăcuța unei remorci),
              cu colțurile de jos rotunjite și o dungă roșie jos, care urcă pe curbe (vezi TablaJos). Pe lateralele părții care coboară
              are o linie gri subțire, până la curbe; umbra se vede doar sub bară. Opțiunile stau toate în dreapta. */}
          <Link
            href="/"
            aria-label="Mărfuri.ro, pagina principală"
            className="relative z-10 shrink-0 @min-[1280px]:flex @min-[1280px]:h-[100px] @min-[1280px]:items-center @min-[1280px]:self-start @min-[1280px]:pb-1 @min-[1280px]:px-[12px] @min-[1440px]:px-[18px] @min-[1600px]:px-[30px] @min-[1280px]:after:pointer-events-none @min-[1280px]:after:absolute @min-[1280px]:after:inset-x-0 @min-[1280px]:after:top-[72px] @min-[1280px]:after:bottom-0 @min-[1280px]:after:-z-10 @min-[1280px]:after:rounded-b-[16px] @min-[1280px]:after:shadow-[0_14px_22px_-10px_rgb(20_22_26/0.35)]"
          >
            <TablaJos />
            {/* sub 1600 px (pe paginile care nu se micșorează) sigla și tabla sunt mai mici, ca tot rândul să încapă în margini */}
            <Logo className="h-[32px] w-auto @min-[1280px]:h-[30px] @min-[1440px]:h-[32px] @min-[1600px]:h-[40px]" />
          </Link>
          <nav aria-label="Principal" className={`ml-auto hidden items-center @min-[1280px]:flex ${user ? "gap-0.5" : "gap-1"}`}>
            <NavLink href="/marfuri" icon={<Box {...ic} />}>Caută marfă</NavLink>
            <NavLink href="/camioane" icon={<Truck {...ic} />}>Caută camion</NavLink>
            <NavLink href="/firme">Firme</NavLink>
            <ToolsMenu />
            {!user && <NavLink href="/preturi">Prețuri</NavLink>}
          </nav>

          <span aria-hidden className="hidden h-[26px] w-px shrink-0 bg-[#DCDCE0] @min-[1440px]:block" />
          <div className="ml-auto flex shrink-0 items-center gap-2 @min-[1280px]:ml-0">
            <div className="flex items-center gap-1">
              {user ? (
                <>
                  <Link href="/cont/mesaje" aria-label={`Mesaje${user.unreadMessages ? `, ${user.unreadMessages} necitite` : ""}`} className={iconBtn}>
                    <Chat width={23} height={23} />
                    <Badge n={user.unreadMessages} />
                  </Link>
                  <NotificationsMenu user={user} />
                  <AccountMenu user={user} />
                </>
              ) : (
                <AuthLink
                  to="autentificare"
                  className={`mr-1 flex shrink-0 items-center rounded-[10px] px-3 py-[9px] text-[17px] ${navFont} whitespace-nowrap text-[#23272E] transition-colors hover:bg-[#F2F2F4]`}
                >
                  {/* link simplu, nu încă un buton: „Publică” rămâne singurul buton din bară */}
                  Intră în cont
                </AuthLink>
              )}
            </div>
            <PublishMenu loggedIn={!!user} />
          </div>
        </div>
        {/* Pe tabletă: opțiunile pe un rând care se derulează */}
        <nav aria-label="Principal (tabletă)" className="flex items-center gap-1 overflow-x-auto border-t border-[#E4E4E7] px-[calc(var(--margine)-10px)] py-1 [scrollbar-width:none] @min-[1280px]:hidden">
          <NavLink href="/marfuri" icon={<Box {...ic} />}>Caută marfă</NavLink>
          <NavLink href="/camioane" icon={<Truck {...ic} />}>Caută camion</NavLink>
          <NavLink href="/firme">Firme</NavLink>
          <NavLink href="/instrumente">Instrumente</NavLink>
          <NavLink href="/preturi">Prețuri</NavLink>
        </nav>
      </header>
      {/* sub navbar; la scroll rămâne lipită de el */}
      <Scurtaturi sticky={sticky} loggedIn={!!user} />
      </DoarPC>
      {sticky && <PhoneTabs loggedIn={!!user} unread={user?.unreadMessages ?? 0} />}
    </>
  );
}
