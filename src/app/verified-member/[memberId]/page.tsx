import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { VerifiedMemberCard } from "@/src/components/verified-member-card";
import { VerifiedMemberPublicActions } from "@/src/components/verified-member-public-actions";
import { createClient } from "@/src/utils/supabase/server";
import { isVerifiedMemberTheme, type VerifiedMemberCardData } from "@/src/utils/verified-member";

export const dynamic = "force-dynamic";

type PublicMemberPageProps = { params: Promise<{ memberId: string }> };

export async function generateMetadata({ params }: PublicMemberPageProps): Promise<Metadata> {
  const { memberId } = await params;
  return {
    title: "Verified Member Card",
    alternates: { canonical: `/verified-member/${encodeURIComponent(memberId)}` },
    robots: { index: true, follow: true },
  };
}

function CardNotFound() {
  return (
    <main className="min-h-screen bg-[#080d1b] text-slate-100 [background-image:radial-gradient(ellipse_at_50%_0%,rgba(74,145,255,.16),transparent_40%)]">
      <header className="border-b border-white/[.08] bg-[#080d1b]/90">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-7"><Link href="/" className="text-xs font-bold tracking-wider">CEO JACK LEARNING HUB</Link><span className="text-[9px] font-bold tracking-[.16em] text-slate-400">VERIFIED MEMBER CARD</span></div>
      </header>
      <section className="mx-auto grid min-h-[70vh] w-full max-w-lg content-center justify-items-center px-4 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-2xl border border-amber-200/20 bg-amber-200/[.06] text-2xl text-amber-200" aria-hidden="true">?</span>
        <span className="mt-5 text-[9px] font-extrabold tracking-[.18em] text-sky-300">MEMBER LOOKUP</span>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Card not found</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">This member ID does not exist, is not verified yet, or is no longer available.</p>
        <Link className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition hover:bg-blue-500" href="/verified-member">Get your verified card <span aria-hidden="true">→</span></Link>
      </section>
    </main>
  );
}

async function loadPublicMember(memberId: string): Promise<{ card: VerifiedMemberCardData; qrImage: string; isOwner: boolean } | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_public_verified_member_card", { p_member_id: memberId });
    if (error) {
      console.error("Could not load public verified member card:", error);
      return null;
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row !== "object") return null;
    const details = row as Record<string, unknown>;
    if (!isVerifiedMemberTheme(details.card_colour) || typeof details.full_name !== "string" || typeof details.photo_url !== "string") return null;

    const qrUrl = `https://ceojacklearninghub.com/verified-member/${memberId}`;
    const card: VerifiedMemberCardData = {
      fullName: details.full_name,
      photoUrl: details.photo_url,
      hobby: typeof details.hobby === "string" ? details.hobby : "Learner",
      level: typeof details.level === "string" ? details.level : "Beginner",
      motto: typeof details.motto === "string" ? details.motto : "Learn. Create. Develop.",
      memberId,
      cardColour: details.card_colour,
      qrUrl,
      createdAt: typeof details.created_at === "string" ? details.created_at : undefined,
    };
    const qrImage = await QRCode.toDataURL(qrUrl, { errorCorrectionLevel: "H", margin: 1, width: 320, color: { dark: "#10233d", light: "#ffffff" } });

    let isOwner = false;
    const { data: claimsData } = await supabase.auth.getClaims();
    const viewerId = claimsData?.claims?.sub;
    if (typeof viewerId === "string") {
      const { data: ownCard, error: ownerLookupError } = await supabase
        .from("verified_member_cards")
        .select("member_id")
        .eq("user_id", viewerId)
        .maybeSingle();
      if (ownerLookupError) console.error("Could not check verified card owner:", ownerLookupError);
      isOwner = ownCard?.member_id === memberId;
    }

    return { card, qrImage, isOwner };
  } catch (error) {
    console.error("Could not load public verified member card:", error);
    return null;
  }
}

export default async function PublicVerifiedMemberPage({ params }: PublicMemberPageProps) {
  const { memberId } = await params;
  if (!/^CJ-\d{4}-\d{4}$/.test(memberId)) return <CardNotFound />;
  const member = await loadPublicMember(memberId);
  if (!member) return <CardNotFound />;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#080d1b] text-slate-100 [background-image:radial-gradient(ellipse_at_50%_0%,rgba(74,145,255,.16),transparent_40%)]">
      <header className="border-b border-white/[.08] bg-[#080d1b]/90">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-7"><Link href="/" className="text-xs font-bold tracking-wider">CEO JACK LEARNING HUB</Link><span className="text-[9px] font-bold tracking-[.16em] text-slate-400">VERIFIED MEMBER CARD</span></div>
      </header>
      <section className="mx-auto grid w-full max-w-3xl justify-items-center px-4 py-8 sm:px-7 sm:py-12">
        <span className="text-[9px] font-extrabold tracking-[.18em] text-sky-300">OFFICIAL LEARNER COMMUNITY</span>
        <h1 className="mt-2 text-center text-2xl font-bold tracking-tight sm:text-3xl">Verified member</h1>
        <p className="mt-2 mb-6 text-center text-sm text-slate-400">This is an official verified member of CEO JACK Learning Hub.</p>
        <VerifiedMemberCard card={member.card} qrImage={member.qrImage} isVerified />
        <VerifiedMemberPublicActions card={member.card} isOwner={member.isOwner} />
      </section>
    </main>
  );
}
