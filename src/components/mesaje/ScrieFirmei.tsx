import { startConversation } from "@/lib/mesaje-actions";
import { Skew, btnCls } from "@/components/cereri/ui";

const CHAT = "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z";

/** „Scrie firmei”: deschide conversația despre anunț (fără cont: duce la „Intră în cont”). */
export function ScrieFirmei({ kind, id, phone }: { kind: "marfa" | "camion"; id: number; phone?: boolean }) {
  const icon = (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={CHAT} />
    </svg>
  );
  return (
    <form action={startConversation.bind(null, kind, id)}>
      {phone ? (
        <button type="submit" className="t-box flex w-full cursor-pointer items-center justify-center gap-2 font-bold">
          {icon}
          Scrie firmei
        </button>
      ) : (
        <button type="submit" className={`${btnCls("lg", "light")} w-full`}>
          <Skew tone="light" />
          {icon}
          Scrie firmei
        </button>
      )}
    </form>
  );
}
