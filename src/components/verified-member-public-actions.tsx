"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { drawVerifiedCard } from "@/src/utils/verified-member-canvas";
import type { VerifiedMemberCardData } from "@/src/utils/verified-member";

export function VerifiedMemberPublicActions({ card, isOwner }: { card: VerifiedMemberCardData; isOwner: boolean }) {
  const [qrImage, setQrImage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(card.qrUrl, { errorCorrectionLevel: "H", margin: 1, width: 320, color: { dark: "#10233d", light: "#ffffff" } })
      .then((value) => { if (!cancelled) setQrImage(value); })
      .catch((qrError: unknown) => { if (!cancelled) setError(qrError instanceof Error ? qrError.message : "The card QR code could not be prepared."); });
    return () => { cancelled = true; };
  }, [card.qrUrl]);

  async function downloadCard() {
    setError("");
    try {
      const canvas = await drawVerifiedCard(card, qrImage);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((image) => image ? resolve(image) : reject(new Error("The card PNG could not be created.")), "image/png"));
      const fileName = `Ceo-Jack-Verified-Card-${card.memberId}.png`;
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "CEO JACK Verified Member Card" });
        return;
      }
      const imageUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000);
    } catch (downloadError) {
      if (downloadError instanceof DOMException && downloadError.name === "AbortError") return;
      setError(downloadError instanceof Error ? downloadError.message : "The card PNG could not be downloaded.");
    }
  }

  async function shareCard() {
    setError("");
    const shareText = "This is an official verified member of Ceo Jack Learning Hub.";
    try {
      if (navigator.share) {
        await navigator.share({ title: "Verified Member Card", text: shareText, url: card.qrUrl });
      } else {
        const message = encodeURIComponent(`${shareText} ${card.qrUrl}`);
        window.open(`https://wa.me/?text=${message}`, "_blank", "noopener,noreferrer");
      }
    } catch (shareError) {
      if (shareError instanceof DOMException && shareError.name === "AbortError") return;
      setError("The card could not be shared. Copy its link from the address bar and try again.");
    }
  }

  return (
    <div className="mt-5 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
      <Link className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-500 sm:col-span-2" href="/verified-member">Get your verified card <span aria-hidden="true">→</span></Link>
      <button className="min-h-12 rounded-xl border border-white/10 bg-white/[.04] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[.08]" type="button" onClick={() => void shareCard()}>Share this card</button>
      {isOwner ? <>
        <Link className="flex min-h-12 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[.08]" href="/verified-member">Edit my card</Link>
        <button className="min-h-12 rounded-xl border border-white/10 bg-white/[.04] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[.08] disabled:cursor-wait disabled:opacity-50" type="button" onClick={() => void downloadCard()} disabled={!qrImage}>Download card</button>
      </> : null}
      {error ? <p className="rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-3 text-sm text-rose-200 sm:col-span-2" role="alert">{error}</p> : null}
    </div>
  );
}
