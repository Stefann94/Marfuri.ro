/**
 * O opțiune din bara de sus (folosit și pe server, și în client): o „pastilă” rotunjită;
 * sub mouse se înroșește doar textul (cu iconița), iar pagina deschisă are fundal roz și text roșu.
 */
export const navItem =
  "relative flex shrink-0 items-center gap-2 rounded-[10px] px-[13px] py-[9px] text-[18px] font-semibold whitespace-nowrap transition-colors @min-[1280px]:@max-[1440px]:px-[9px] @min-[1280px]:@max-[1440px]:text-[16px]";
export const navItemIdle = "text-ink hover:text-brand-600";
export const navItemOn = "bg-[#FDECEB] text-[#B3170F]";
