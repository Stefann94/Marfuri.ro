/** Săgeata roșie a unei ferestre, spre butonul sau câmpul care a deschis-o. Are margine albă, ca să se vadă și peste poze. */
export function Sageata({ width, down = false, className = "", left }: { width: number; down?: boolean; className?: string; left?: number }) {
  return (
    <svg aria-hidden width={width} height={width / 2} viewBox="0 0 36 18" className={`absolute z-10 ${down ? "rotate-180" : ""} ${className}`} style={left == null ? undefined : { left }}>
      <path d="M1.5 18 18 1.8 34.5 18" fill="#DC2A21" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
