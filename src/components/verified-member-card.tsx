import { SiteLogoMark } from "@/src/components/site-logo-mark";
import NextImage from "next/image";
import type { VerifiedMemberCardData } from "@/src/utils/verified-member";
import { getWorldYear } from "@/src/utils/world-time";

const cardBackgrounds = {
  "royal-black": "linear-gradient(135deg, #101011, #292315)",
  "ocean-blue": "linear-gradient(135deg, #061a3d, #0c4b79)",
  "emerald-green": "linear-gradient(135deg, #062d25, #14714e)",
  "royal-purple": "linear-gradient(135deg, #251044, #702c78)",
  "sunset-orange": "linear-gradient(135deg, #f07838, #b93369)",
} as const;

export function VerifiedMemberCard({ card, qrImage, isVerified = false }: { card: VerifiedMemberCardData; qrImage: string; isVerified?: boolean }) {
  const since = card.createdAt ? getWorldYear(new Date(card.createdAt)) : getWorldYear();
  const accent = card.cardColour === "ocean-blue" ? "text-sky-100" : card.cardColour === "sunset-orange" ? "text-orange-100" : "text-amber-200";

  return (
    <article
      className="relative isolate grid aspect-[1.588] w-full grid-rows-[auto_1fr_auto] overflow-hidden rounded-2xl border border-white/20 p-[4.5%] text-white shadow-2xl shadow-black/30 sm:rounded-[1.4rem]"
      style={{ backgroundImage: cardBackgrounds[card.cardColour] }}
      aria-label={`Verified member card for ${card.fullName}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-[.08] [background-image:repeating-linear-gradient(135deg,transparent_0,transparent_26px,#fff_27px,transparent_28px)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 flex -rotate-[22deg] flex-col justify-around overflow-hidden whitespace-nowrap text-[clamp(1.2rem,4vw,3.8rem)] font-black tracking-widest text-white/[.04]">
        <span>CEO JACK LEARNING HUB</span><span>CEO JACK LEARNING HUB</span><span>CEO JACK LEARNING HUB</span>
      </div>

      <header className="relative z-10 flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <SiteLogoMark className="size-8 shrink-0 rounded-lg object-cover ring-1 ring-white/30 sm:size-11" width={64} height={64} alt="CEO JACK Learning Hub crest" />
          <span className="grid min-w-0 leading-tight"><strong className="truncate text-[clamp(.55rem,1.6vw,.9rem)] font-black tracking-wide">CEO JACK</strong><small className="mt-1 truncate text-[clamp(.38rem,1vw,.58rem)] font-bold tracking-[.2em] text-white/70">LEARNING HUB</small></span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/35 bg-black/20 px-2 py-1 text-[clamp(.38rem,1vw,.58rem)] font-extrabold tracking-wide text-white/90 sm:gap-1.5 sm:px-3">
          <span className={accent} aria-hidden="true">✦</span><span>VERIFIED MEMBER</span>
        </span>
      </header>

      <div className="relative z-10 grid min-h-0 grid-cols-[minmax(55px,24%)_minmax(0,1fr)] items-center gap-[4%] py-[3%] sm:grid-cols-[minmax(90px,25%)_minmax(0,1fr)]">
        <div className="relative aspect-square overflow-hidden rounded-full border-[3px] border-white/80 bg-white/10 shadow-lg sm:border-4">
          {card.photoUrl ? <NextImage fill sizes="(max-width: 640px) 22vw, 160px" unoptimized className="object-cover" src={card.photoUrl} alt={`${card.fullName}'s member portrait`} crossOrigin="anonymous" /> : <div className="grid size-full place-items-center p-2"><SiteLogoMark className="size-full object-contain" width={160} height={160} alt="CEO JACK Learning Hub logo placeholder" /></div>}
        </div>
        <div className="min-w-0 self-center">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <h2 className="min-w-0 truncate text-[clamp(.8rem,3.2vw,2rem)] font-black leading-tight tracking-tight">{card.fullName || "Your Name"}</h2>
            {isVerified ? <span className="grid size-4 shrink-0 place-items-center rounded-full bg-blue-500 text-[.65rem] font-black text-white ring-2 ring-white/70 sm:size-6 sm:text-sm" role="img" aria-label="Verified">✓</span> : null}
          </div>
          <p className={`mt-2 truncate text-[clamp(.43rem,1.25vw,.75rem)] font-bold uppercase tracking-wide ${accent}`}>{card.hobby || "Learner"}<span aria-hidden="true"> · </span>{card.level || "Beginner"} learner</p>
          <p className="mt-1 truncate text-[clamp(.42rem,1.15vw,.7rem)] text-white/75">ID: {card.memberId || "CJ-0000-0000"}</p>
          <p className="mt-2 line-clamp-2 text-[clamp(.45rem,1.2vw,.72rem)] italic leading-snug text-white/85">“{card.motto || "Learn. Create. Develop."}”</p>
        </div>
      </div>

      <footer className="relative z-10 flex min-w-0 items-end justify-between gap-2">
        <div className="grid min-w-0 gap-1 text-[clamp(.38rem,1vw,.58rem)] font-bold tracking-wide text-white/85">
          <strong>MEMBER SINCE {since}</strong><span className="truncate font-normal text-white/65">ceojacklearninghub.com</span>
        </div>
        <div className="relative grid size-[clamp(2.75rem,12vw,5.75rem)] shrink-0 place-items-center overflow-hidden rounded-md bg-white p-1 sm:rounded-lg sm:p-1.5">
          {qrImage ? <NextImage fill sizes="96px" unoptimized className="p-1 object-contain sm:p-1.5" src={qrImage} alt="QR code linking to this verified member card" /> : <span className="text-[.55rem] font-bold text-slate-500">QR</span>}
        </div>
      </footer>
    </article>
  );
}
