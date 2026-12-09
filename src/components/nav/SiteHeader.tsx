import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight, Ban, Bell, Book, Box, Building, Calc, Card, Chat, ChevronDown, Doc, Fuel, Gear, Grid, Help, LogOut, Paste, Phone, Pin, Plus, RouteIcon, Shield, Star, Truck, Users,
} from "@/components/icons";
import { Dropdown, NavLink } from "./NavClient";
import { navItem, navItemIdle } from "./styles";
import { PhoneHeader, PhoneTabs } from "@/components/phone/PhoneNav";
import { loadsOf, trucksOf } from "@/components/phone/ui";
import { Logo } from "@/components/brand/Logo";
import { initials } from "@/lib/auth";
import { SITE } from "@/lib/site";

export type NavNotification = { id: string; title: string; text: string; href: string; when: string; unread: boolean; kind: "load" | "offer" | "doc" | "rating" };
export type NavUser = { name: string; company: string; initials: string; verified: boolean; unreadMessages: number; notifications: NavNotification[] };

const TOOLS = [
  { href: "/instrumente/calculator-cursa", title: "Calculator de cursă", text: "Km, taxe de drum, motorină, cost pe km", icon: Calc },
  { href: "/instrumente/preturi-rute", title: "Prețuri medii pe rute", text: "Cât se plătește acum pe o rută", icon: RouteIcon },
  { href: "/instrumente/restrictii", title: "Restricții de circulație", text: "Europa, zile libere, acces București", icon: Ban },
  { href: "/instrumente/motorina-curs", title: "Motorină și curs BNR", text: "Prețuri pe țări, conversie valutară", icon: Fuel },
  { href: "/instrumente/formulare", title: "Formulare", text: "Adeverință șofer, comandă, CMR", icon: Doc },
  { href: "/instrumente/calculator-ldm", title: "Calculator LDM și paleți", text: "Câți metri de podea ocupă marfa", icon: Box },
];

const ACCOUNT = [
  { href: "/cont", label: "Panoul meu", icon: Grid },
  { href: "/cont/zona", label: "Zona și rutele mele", icon: Pin },
  { href: "/cont/firma", label: "Firma mea (fișa de încredere)", icon: Building },
  { href: "/cont/flota", label: "Flota mea", icon: Truck },
  { href: "/cont/alerte", label: "Alerte", icon: Bell },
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

/** Rândul unui meniu: plăcuță cu iconiță; la trecere, fundal gri și plăcuța devine roșie. Cel evidențiat are plăcuța roșie din start. */
function MenuRow({ href, icon, title, text, highlight }: { href: string; icon: ReactNode; title: string; text?: string; highlight?: boolean }) {
  return (
    <Link href={href} className="group/row flex items-center gap-3.5 rounded-[6px] p-3 transition-colors hover:bg-[#F4F4F5]">
      <span
        className={`flex size-[42px] shrink-0 items-center justify-center rounded-[6px] transition-colors ${
          highlight ? "bg-brand-600 text-white" : "bg-[#F4F4F5] text-ink group-hover/row:bg-brand-600 group-hover/row:text-white"
        }`}
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[16px] leading-tight font-bold text-ink">{title}</span>
        {text && <span className="mt-0.5 text-[14px] leading-snug text-muted">{text}</span>}
      </span>
    </Link>
  );
}

/** Rând de meniu cu linie roșie la hover: niciun rând nu e marcat dinainte; sub mouse apar linia din stânga, titlul roșu și săgeata. */
function LineRow({ href, icon, title, text }: { href: string; icon: ReactNode; title: string; text?: string }) {
  return (
    <Link
      href={href}
      className="group/row flex items-center gap-3.5 border-t border-[#EFEFF1] px-5 py-3.5 transition-[background-color,box-shadow] hover:bg-[#FAFAFA] hover:shadow-[inset_3px_0_0_#C8201A] focus-visible:bg-[#FAFAFA] focus-visible:shadow-[inset_3px_0_0_#C8201A] focus-visible:outline-none"
    >
      <span className="flex size-[42px] shrink-0 items-center justify-center bg-[#F4F4F5] text-graphite">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[16px] leading-tight font-bold text-ink transition-colors group-hover/row:text-brand-600 group-focus-visible/row:text-brand-600">{title}</span>
        {text && <span className="mt-0.5 text-[14px] leading-snug text-muted">{text}</span>}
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
      buttonClass={`group ${navItem} ${navItemIdle} cursor-pointer aria-expanded:text-brand-600`}
      trigger={
        <>
          Instrumente
          <ChevronDown strokeWidth={2.6} className="transition-transform group-aria-expanded:rotate-180" />
        </>
      }
      title="Instrumente"
      meta={`${TOOLS.length} unelte`}
      width={560}
      panelClass="grid grid-cols-2 gap-1 px-2.5 pt-1.5 pb-2.5"
      footer={
        <Link href="/ghiduri" className={`${footLink} w-full justify-between`}>
          <span className="flex items-center gap-2">
            <Book width={17} height={17} />
            Ghiduri pentru transportatori și expeditori
          </span>
          <ArrowRight width={18} height={18} />
        </Link>
      }
    >
      {TOOLS.map((t, i) => (
        <MenuRow key={t.href} href={t.href} icon={<t.icon />} title={t.title} text={t.text} highlight={i === 0} />
      ))}
    </Dropdown>
  );
}

function PublishMenu({ loggedIn }: { loggedIn: boolean }) {
  return (
    <Dropdown
      align="right"
      buttonClass="group relative flex min-h-[50px] cursor-pointer items-center px-6 text-[17px] font-extrabold whitespace-nowrap text-white xl:max-wide:px-5 wide:text-[18px]"
      trigger={
        <>
          <span aria-hidden className="absolute inset-0 -skew-x-[6deg] rounded-[4px] bg-brand-600 transition-colors group-hover:bg-[#A8180F] group-aria-expanded:bg-[#A8180F]" />
          <span className="relative flex items-center gap-2">
            <Plus width={21} height={21} strokeWidth={2.8} />
            Publică
            {loggedIn && <ChevronDown className="xl:max-wide:hidden" />}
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
          <Link href="/cont/alerte" className={footLink}>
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
        user.notifications.map((n) => {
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
        })
      )}
    </Dropdown>
  );
}

function AccountMenu({ user }: { user: NavUser }) {
  return (
    <Dropdown
      align="right"
      label="Contul meu"
      buttonClass="mr-1.5 ml-1.5 flex items-center gap-1 rounded-full border-2 border-[#8A8F97] p-[3px] pr-3 text-graphite transition-colors hover:border-brand-600 hover:bg-[#FFF8F7]"
      openClass="border-brand-600 bg-[#FFF8F7]"
      trigger={<><span className="flex size-[38px] items-center justify-center rounded-full bg-graphite text-sm font-extrabold text-white">{initials(user.name)}</span><span className="ml-1.5 max-w-[110px] truncate text-[16px] font-bold text-ink lg:max-xl:max-w-[190px] wide:max-w-[130px] min-[100rem]:max-w-[220px]">{user.name}</span><ChevronDown /></>}
      title="Contul meu"
      meta={user.company}
      width={540}
      panelClass="p-2"
    >
      <div className="mb-1.5 flex items-center gap-3 border-b border-line px-3 pt-2 pb-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-graphite font-extrabold text-white">{user.initials}</span>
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
    <div className="t-pc bg-[#23272E] text-[14.5px] font-medium text-[#E3E6EA]">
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
          <span className={`${item} max-lg:hidden`}>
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

/** Bara principală: logo-ul, opțiunile, contul și butonul „Publică”. */
export function SiteHeader({ user, loads, trucks, sticky = true }: { user: NavUser | null; loads?: number; trucks?: number; sticky?: boolean }) {
  const unreadNotif = user?.notifications.filter((n) => n.unread).length ?? 0;
  const ic = { width: 24, height: 24, strokeWidth: 2.4, className: "shrink-0 text-brand-600" };

  return (
    <>
      <TrustStrip loads={loads} trucks={trucks} />
      {sticky && <PhoneHeader unread={user ? unreadNotif + user.unreadMessages : 0} />}
      <header className={`t-pc ${sticky ? "sticky top-0" : "relative"} z-40 overflow-x-clip bg-white shadow-[0_1px_0_#DCDCE0,0_8px_18px_rgb(20_22_26/0.18)]`}>
        <div data-rand className="relative z-10 flex h-[88px] items-center gap-4 px-(--margine) wide:gap-5 min-[100rem]:gap-7">
          <Link href="/" aria-label="Mărfuri.ro, pagina principală" className="shrink-0">
            <Logo className="h-[32px] w-auto wide:h-[37px]" />
          </Link>
          <nav aria-label="Principal" className={`mx-auto hidden translate-y-[4px] items-center xl:flex ${user ? "gap-[clamp(2px,calc(3.6vw-47px),22px)]" : "gap-[clamp(4px,1.1vw,22px)]"}`}>
            <NavLink href="/marfuri" icon={<Box {...ic} />}>Caută marfă</NavLink>
            <NavLink href="/camioane" icon={<Truck {...ic} />}>Caută camion</NavLink>
            <NavLink href="/firme">Firme</NavLink>
            <ToolsMenu />
            {!user && <NavLink href="/preturi">Prețuri</NavLink>}
          </nav>

          <div className="ml-auto flex shrink-0 translate-y-[4px] items-center gap-2 xl:ml-0">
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
                <Link
                  href="/cont/autentificare"
                  className="relative isolate mx-2 flex min-h-[50px] shrink-0 items-center px-6 text-[16px] font-bold whitespace-nowrap text-ink transition-colors before:absolute before:inset-0 before:-z-10 before:-skew-x-[6deg] before:rounded-[4px] before:border-2 before:border-[#23272E] before:transition-colors hover:text-brand-600 hover:before:border-brand-600 hover:before:bg-[#FFF8F7] wide:text-[17px]"
                >
                  Intră în cont
                </Link>
              )}
            </div>
            <PublishMenu loggedIn={!!user} />
          </div>
        </div>
        {/* Pe tabletă: opțiunile pe un rând care se derulează */}
        <nav aria-label="Principal (tabletă)" className="flex items-center gap-1 overflow-x-auto border-t border-[#E4E4E7] px-[calc(var(--margine)-10px)] py-1 [scrollbar-width:none] xl:hidden">
          <NavLink href="/marfuri" icon={<Box {...ic} />}>Caută marfă</NavLink>
          <NavLink href="/camioane" icon={<Truck {...ic} />}>Caută camion</NavLink>
          <NavLink href="/firme">Firme</NavLink>
          <NavLink href="/instrumente">Instrumente</NavLink>
          <NavLink href="/preturi">Prețuri</NavLink>
        </nav>
      </header>
      {sticky && <PhoneTabs loggedIn={!!user} unread={user?.unreadMessages ?? 0} />}
    </>
  );
}
