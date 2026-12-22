/** O opțiune din bara de sus (folosit și pe server, și în client); pagina deschisă e subliniată cu roșu. */
export const navItem =
  "relative flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2.5 text-[18px] @min-[1280px]:px-1.5 font-extrabold whitespace-nowrap transition-colors @min-[1280px]:@max-[1440px]:text-[17px] @min-[1440px]:px-2 @min-[1600px]:px-3";
export const navItemIdle = "text-ink hover:text-brand-600";
export const navItemOn = "text-brand-600 after:absolute after:inset-x-2.5 @min-[1280px]:after:inset-x-1.5 after:-bottom-0.5 after:h-[3px] after:rounded-sm after:bg-brand-600 @min-[1440px]:after:inset-x-2 @min-[1600px]:after:inset-x-3";
