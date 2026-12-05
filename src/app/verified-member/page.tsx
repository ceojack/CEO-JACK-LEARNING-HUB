"use client";

import Link from "next/link";
import NextImage from "next/image";
import QRCode from "qrcode";
import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { VerifiedMemberCard } from "@/src/components/verified-member-card";
import { drawVerifiedCard } from "@/src/utils/verified-member-canvas";
import { createClient } from "@/src/utils/supabase/client";
import { isSupabaseConfigured } from "@/src/utils/supabase/config";
import { isVerifiedMemberTheme, VERIFIED_MEMBER_THEMES, type VerifiedMemberCardData, type VerifiedMemberTheme } from "@/src/utils/verified-member";

const hobbyOptions = ["Coding", "English", "Business", "Music", "Design", "Science", "Sports", "Entrepreneurship", "Reading", "Art", "Leadership"];
const levels = ["Beginner", "Intermediate", "Pro", "Master"];
const bucketName = "verified-member-photos";
const defaultMotto = "Learn. Create. Develop.";
const themeSwatches: Record<VerifiedMemberTheme, string> = {
  "royal-black": "linear-gradient(135deg,#101011,#b89434)",
  "ocean-blue": "linear-gradient(135deg,#061a3d,#1476b5)",
  "emerald-green": "linear-gradient(135deg,#062d25,#159b69)",
  "royal-purple": "linear-gradient(135deg,#251044,#9c4fb2)",
  "sunset-orange": "linear-gradient(135deg,#f07838,#b93369)",
};

type ProfileResponse = {
  user?: { fullName?: string; avatarUrl?: string };
  profile?: { hobby?: string; level?: string; avatarUrl?: string } | null;
  error?: string;
};
type CardResponse = { card?: (VerifiedMemberCardData & { isVerified?: boolean }) | null; error?: string };

function mapLearnerLevel(value?: string) {
  if (!value) return "Beginner";
  if (levels.includes(value)) return value;
  if (/secondary/i.test(value)) return "Intermediate";
  if (/higher/i.test(value)) return "Pro";
  if (/independent/i.test(value)) return "Master";
  return "Beginner";
}

function publicCardUrl(id: string) {
  return `https://ceojacklearninghub.com/verified-member/${encodeURIComponent(id)}`;
}

function compressPhoto(file: File) {
  return new Promise<Blob>((resolve, reject) => {
    const image = new Image();
    const sourceUrl = URL.createObjectURL(file);
    image.onload = () => {
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 800;
      const context = canvas.getContext("2d");
      URL.revokeObjectURL(sourceUrl);
      if (!context) return reject(new Error("Your photo could not be prepared. Try another image."));
      context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, 800, 800);
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Your photo could not be prepared. Try another image.")), "image/jpeg", 0.88);
    };
    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error("Choose a valid photo file."));
    };
    image.src = sourceUrl;
  });
}

export default function VerifiedMemberPage() {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [userId, setUserId] = useState("");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [fullName, setFullName] = useState("");
  const [hobby, setHobby] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [motto, setMotto] = useState(defaultMotto);
  const [cardColour, setCardColour] = useState<VerifiedMemberTheme>("ocean-blue");
  const [memberId, setMemberId] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [createdAt, setCreatedAt] = useState<string>();
  const [qrImageResult, setQrImageResult] = useState<{ url: string; dataUrl: string } | null>(null);
  const [generated, setGenerated] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [downloadFallbackUrl, setDownloadFallbackUrl] = useState("");
  const photoObjectUrl = useRef("");

  function markCardChanged() {
    setGenerated(false);
    setIsVerified(false);
    setQrUrl("");
    setStatus("");
  }

  useEffect(() => {
    let cancelled = false;
    async function loadMember() {
      setLoading(true);
      setError("");
      if (!isSupabaseConfigured()) {
        setError("Account access is not configured yet. Please try again later.");
        setLoading(false);
        return;
      }

      try {
        const supabase = createClient();
        const { data: authData, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        const session = authData.session;
        if (!session) {
          if (!cancelled) setSignedIn(false);
          return;
        }
        if (!cancelled) {
          setSignedIn(true);
          setUserId(session.user.id);
        }

        const headers = { Authorization: `Bearer ${session.access_token}` };
        const [profileResponse, cardResponse] = await Promise.all([
          fetch("/api/profile", { headers, cache: "no-store" }),
          fetch("/api/verified-member", { headers, cache: "no-store" }),
        ]);
        const profileResult = await profileResponse.json() as ProfileResponse;
        const cardResult = await cardResponse.json() as CardResponse;
        if (!profileResponse.ok) throw new Error(profileResult.error || "Your learner profile could not be loaded.");
        if (!cardResponse.ok) throw new Error(cardResult.error || "Your member card could not be loaded.");
        if (cancelled) return;

        const avatar = profileResult.user?.avatarUrl || profileResult.profile?.avatarUrl || "";
        setFullName(profileResult.user?.fullName || "");
        setHobby(profileResult.profile?.hobby || "");
        setLevel(mapLearnerLevel(profileResult.profile?.level));
        setProfilePhoto(avatar);
        setPhotoUrl(avatar);

        if (cardResult.card) {
          const savedCard = cardResult.card;
          setFullName(savedCard.fullName || profileResult.user?.fullName || "");
          setHobby(savedCard.hobby || profileResult.profile?.hobby || "");
          setLevel(mapLearnerLevel(savedCard.level));
          setMotto(savedCard.motto || defaultMotto);
          setCardColour(isVerifiedMemberTheme(savedCard.cardColour) ? savedCard.cardColour : "ocean-blue");
          setMemberId(savedCard.memberId || "");
          setQrUrl(savedCard.qrUrl || publicCardUrl(savedCard.memberId));
          setPhotoUrl(savedCard.photoUrl || avatar);
          setCreatedAt(savedCard.createdAt);
          setGenerated(Boolean(savedCard.memberId));
          setIsVerified(Boolean(savedCard.isVerified));
        } else {
          setMemberId("");
          setQrUrl("");
          setGenerated(false);
          setIsVerified(false);
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Your member card could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadMember();
    return () => {
      cancelled = true;
      if (photoObjectUrl.current) URL.revokeObjectURL(photoObjectUrl.current);
    };
  }, []);

  const card = useMemo<VerifiedMemberCardData>(() => ({
    fullName: fullName.trim() || "Your Name",
    photoUrl,
    hobby: hobby || "Learner",
    level,
    motto: motto.trim() || defaultMotto,
    memberId,
    cardColour,
    qrUrl,
    createdAt,
  }), [cardColour, createdAt, fullName, hobby, level, memberId, motto, photoUrl, qrUrl]);
  const qrImage = isVerified && qrImageResult?.url === qrUrl ? qrImageResult.dataUrl : "";

  useEffect(() => {
    let cancelled = false;
    if (!qrUrl || !isVerified) return;
    void QRCode.toDataURL(qrUrl, { errorCorrectionLevel: "H", margin: 1, width: 320, color: { dark: "#10233d", light: "#ffffff" } })
      .then((value) => { if (!cancelled) setQrImageResult({ url: qrUrl, dataUrl: value }); })
      .catch(() => { if (!cancelled) setError("The card QR code could not be created. Try changing a card detail."); });
    return () => { cancelled = true; };
  }, [isVerified, qrUrl]);

  async function signInWithGoogle() {
    setError("");
    try {
      const callback = new URL("/auth/callback", window.location.origin);
      callback.searchParams.set("next", "/verified-member");
      const { error: oauthError } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { queryParams: { prompt: "select_account" }, redirectTo: callback.toString() },
      });
      if (oauthError) throw oauthError;
    } catch (oauthError) {
      setError(oauthError instanceof Error ? oauthError.message : "Google sign-in could not start. Please try again.");
    }
  }

  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    setError("");
    if (!file.type.startsWith("image/")) return setError("Choose an image file for your card photo.");
    if (file.size > 12 * 1024 * 1024) return setError("Choose a photo smaller than 12 MB.");
    try {
      const blob = await compressPhoto(file);
      if (photoObjectUrl.current) URL.revokeObjectURL(photoObjectUrl.current);
      photoObjectUrl.current = URL.createObjectURL(blob);
      setPhotoBlob(blob);
      setPhotoUrl(photoObjectUrl.current);
      markCardChanged();
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "The photo could not be prepared.");
    }
  }

  function useProfilePhoto() {
    setPhotoBlob(null);
    setPhotoUrl(profilePhoto);
    setError("");
    markCardChanged();
  }

  const generateCard = useCallback(async () => {
    setError("");
    setStatus("");
    if (!signedIn) return setError("Sign in to your Learning Hub account before saving a member card.");
    if (fullName.trim().length < 2) return setError("Enter your full name to continue.");
    if (!photoUrl) return setError("Upload a photo or choose your profile photo to continue.");
    if (!hobby) return setError("Choose a hobby to continue.");

    setSaving(true);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getSession();
      if (authError || !authData.session) throw new Error("Your session has expired. Sign in again to save your card.");

      let photoToUpload = photoBlob;
      let savedPhotoUrl = photoUrl;
      const isCardStoragePhoto = photoUrl.includes(`/storage/v1/object/public/${bucketName}/${userId}/`);
      if (!photoToUpload && !isCardStoragePhoto) {
        const response = await fetch(photoUrl, { mode: "cors" });
        if (!response.ok) throw new Error("Your profile photo could not be copied. Upload a photo from your device instead.");
        const remotePhoto = await response.blob();
        photoToUpload = await compressPhoto(new File([remotePhoto], "profile-photo", { type: remotePhoto.type || "image/jpeg" }));
      }
      if (photoToUpload) {
        const path = `${userId}/member-photo.jpg`;
        const { error: uploadError } = await supabase.storage.from(bucketName).upload(path, photoToUpload, { contentType: "image/jpeg", upsert: true, cacheControl: "3600" });
        if (uploadError) throw new Error(`Photo upload failed: ${uploadError.message}`);
        savedPhotoUrl = supabase.storage.from(bucketName).getPublicUrl(path).data.publicUrl;
      }

      const response = await fetch("/api/verified-member", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authData.session.access_token}` },
        body: JSON.stringify({ fullName: fullName.trim(), photoUrl: savedPhotoUrl, hobby, level, motto: motto.trim(), cardColour }),
      });
      const result = await response.json() as CardResponse;
      if (!response.ok || !result.card) throw new Error(result.error || "Your card could not be saved.");

      setPhotoUrl(result.card.photoUrl);
      setPhotoBlob(null);
      setMemberId(result.card.memberId);
      setQrUrl(result.card.qrUrl || publicCardUrl(result.card.memberId));
      setCreatedAt(result.card.createdAt);
      setGenerated(true);
      setIsVerified(Boolean(result.card.isVerified));
      setStatus(result.card.isVerified ? "Your verified member card and QR link are ready." : "Your card is saved. Complete your learner profile to verify it and activate the QR link.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your card could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }, [cardColour, fullName, hobby, level, motto, photoBlob, photoUrl, signedIn, userId]);

  async function downloadCard() {
    setError("");
    setDownloadFallbackUrl("");
    try {
      const canvas = await drawVerifiedCard(card, qrImage);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("The card PNG could not be created.")), "image/png"));
      const imageFile = new File([blob], `CEO-JACK-Verified-Card-${card.memberId}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [imageFile] })) {
        await navigator.share({ files: [imageFile], title: "CEO JACK Verified Member Card" });
        return;
      }
      const imageUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = imageFile.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000);
    } catch (downloadError) {
      if (downloadError instanceof DOMException && downloadError.name === "AbortError") return;
      setError(downloadError instanceof Error ? downloadError.message : "The card download could not be created.");
      try {
        const canvas = await drawVerifiedCard(card, qrImage);
        canvas.toBlob((blob) => { if (blob) setDownloadFallbackUrl(URL.createObjectURL(blob)); }, "image/png");
      } catch { /* Keep the download error visible if an image preview cannot be created. */ }
    }
  }

  async function copyCardLink() {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setStatus("Card link copied to your clipboard.");
    } catch {
      setError("The card link could not be copied on this browser.");
    }
  }

  const selectedTheme = VERIFIED_MEMBER_THEMES.find((theme) => theme.id === cardColour)?.name || "Ocean Blue";

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#080d1b] text-slate-100 [background-image:radial-gradient(ellipse_at_75%_-15%,rgba(74,145,255,.16),transparent_40%)]">
      <header className="sticky top-0 z-20 border-b border-white/[.08] bg-[#080d1b]/90 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-7 lg:px-10">
          <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-300">
            <span aria-hidden="true">←</span><span>Dashboard</span>
          </Link>
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2 text-right" aria-label="CEO JACK Learning Hub">
            <span className="grid size-8 place-items-center rounded-lg border border-sky-200/20 bg-sky-300/10 text-xs font-black text-sky-100">CJ</span>
            <span className="grid leading-tight"><strong className="text-[10px] tracking-wider">CEO JACK</strong><small className="mt-1 text-[7px] font-bold tracking-[.2em] text-slate-400">LEARNING HUB</small></span>
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-7 sm:py-10 lg:px-10">
        <section className="mb-7 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-extrabold tracking-[.18em] text-sky-300">YOUR LEARNER PROFILE</p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight sm:text-4xl">Verified Member Card</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Create a member card for your learning journey. Personalize it, preview it, and save it to your profile.</p>
          </div>
          <Link href="/profile" className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-3 text-xs font-semibold text-slate-300 transition hover:bg-white/[.07] hover:text-white">Manage profile <span aria-hidden="true">↗</span></Link>
        </section>

        {loading ? <div className="grid animate-pulse gap-6 lg:grid-cols-2" aria-label="Loading verified member page" role="status"><div className="aspect-[1.588] rounded-2xl border border-white/10 bg-white/[.04]" /><div className="min-h-[420px] rounded-2xl border border-white/10 bg-white/[.04]" /><span className="sr-only">Loading your member card…</span></div> : null}

        {!loading && !signedIn ? <section className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-[#111a2d] p-6 shadow-2xl shadow-black/20 sm:p-9">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl border border-sky-300/20 bg-sky-300/10 text-xl text-sky-200" aria-hidden="true">✓</div>
          <h2 className="mt-4 text-center text-xl font-bold">Sign in to create your card</h2>
          <p className="mt-2 text-center text-sm leading-6 text-slate-400">Use your Learning Hub account. Your card will be saved to your learner profile.</p>
          <Link href="/auth?mode=signin&next=%2Fverified-member" className="mt-6 flex min-h-12 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-bold text-white transition hover:brightness-110">Sign in with email or Google</Link>
          <button type="button" onClick={() => void signInWithGoogle()} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[.08]"><span className="grid size-6 place-items-center rounded-full bg-white font-bold text-blue-600">G</span>Continue with Google</button>
          {error ? <p className="mt-4 rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-3 text-sm text-rose-200" role="alert">{error}</p> : null}
        </section> : null}

        {!loading && signedIn ? <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,1fr)] xl:gap-8">
          <div className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-[#10182a] p-4 shadow-xl shadow-black/10 sm:p-5" aria-labelledby="preview-title">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div><p className="text-[9px] font-extrabold tracking-[.17em] text-sky-300">LIVE PREVIEW</p><h2 id="preview-title" className="mt-1 text-base font-semibold sm:text-lg">Your member card</h2></div>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[.06] px-2.5 py-1 text-[9px] font-bold tracking-wide text-emerald-200"><span className="size-1.5 rounded-full bg-emerald-300" />UPDATING</span>
              </div>
              <VerifiedMemberCard card={card} qrImage={qrImage} isVerified={isVerified} />
              <p className="mt-3 text-xs leading-5 text-slate-500">{generated && isVerified ? "Saved and verified: this QR code opens the card stored in your account." : generated ? "Saved to your account, but the public QR stays inactive until your learner profile is complete." : "Preview only: save your card to store it in Supabase and activate its member ID and QR link."}</p>
            </section>

            {generated && isVerified ? <section className="grid gap-2 sm:grid-cols-2" aria-label="Member card actions">
              <button type="button" onClick={() => void downloadCard()} disabled={!qrImage} className="sm:col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-500 disabled:cursor-wait disabled:opacity-50">Download / Share Card</button>
              <button type="button" onClick={() => void copyCardLink()} className="min-h-11 rounded-xl border border-white/10 bg-white/[.04] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[.08]">Copy card link</button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`I am a Verified Member of CEO JACK Learning Hub. See my card: ${qrUrl}`)}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center rounded-xl border border-white/10 bg-white/[.04] px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/[.08]">Share on WhatsApp</a>
              {downloadFallbackUrl ? <div className="sm:col-span-2 rounded-xl border border-amber-200/15 bg-amber-200/[.04] p-3 text-center"><p className="mb-3 text-xs text-slate-300">If the download did not start, save this image from your browser.</p><NextImage src={downloadFallbackUrl} alt="Verified member card download preview" width={1080} height={680} unoptimized className="mx-auto h-auto w-full max-w-md rounded-lg" /></div> : null}
            </section> : null}
            {generated && !isVerified ? <section className="rounded-2xl border border-amber-200/15 bg-amber-200/[.04] p-4 text-sm leading-6 text-amber-100" role="status">Your card is saved. Complete your learner profile to unlock the verified tick and active QR link.<Link href="/profile" className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-amber-100/20 px-3 text-xs font-bold text-amber-50 hover:bg-amber-100/10">Complete learner profile →</Link></section> : null}
          </div>

          <section className="rounded-2xl border border-white/10 bg-[#10182a] p-4 shadow-xl shadow-black/10 sm:p-6" aria-labelledby="form-title">
            <div className="mb-5 border-b border-white/[.07] pb-4"><p className="text-[9px] font-extrabold tracking-[.17em] text-sky-300">MEMBER DETAILS</p><h2 id="form-title" className="mt-1 text-lg font-semibold">Personalize your card</h2><p className="mt-1 text-xs leading-5 text-slate-400">Update your details and save to refresh your card.</p></div>

            <form className="grid gap-5" onSubmit={(event) => { event.preventDefault(); void generateCard(); }}>
              <fieldset className="grid gap-3"><legend className="mb-2 text-sm font-semibold text-slate-200">Member photo <span className="text-sky-300">*</span></legend>
                <label className="flex min-h-24 cursor-pointer items-center gap-4 rounded-xl border border-dashed border-sky-300/30 bg-sky-300/[.04] p-3 transition hover:border-sky-200/60 hover:bg-sky-300/[.07] focus-within:outline-2 focus-within:outline-sky-300">
                  <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-sky-200/70 bg-slate-800 text-xs text-slate-400">{photoUrl ? <NextImage src={photoUrl} alt="Learner photo preview" fill sizes="64px" unoptimized className="object-cover" /> : "Photo"}</span>
                  <span className="min-w-0"><strong className="block text-sm font-semibold text-slate-100">Choose a photo</strong><small className="mt-1 block text-xs leading-5 text-slate-400">Take one or choose an image from your device (max 12 MB).</small></span>
                  <input className="sr-only" type="file" accept="image/*" capture="user" onChange={(event) => void selectPhoto(event)} />
                </label>
                {profilePhoto ? <button type="button" onClick={useProfilePhoto} className="min-h-10 rounded-lg border border-white/10 bg-white/[.03] px-3 text-xs font-semibold text-slate-300 transition hover:bg-white/[.07]">Use my profile photo</button> : null}
              </fieldset>

              <label className="grid gap-2 text-sm font-medium text-slate-200">Full name <span className="sr-only">required</span><input required minLength={2} maxLength={80} value={fullName} onChange={(event) => { setFullName(event.target.value); markCardChanged(); }} placeholder="Enter your full name" className="min-h-11 w-full rounded-xl border border-white/10 bg-[#0a1120] px-3 text-base text-white outline-none placeholder:text-slate-600 focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/10" /></label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid min-w-0 gap-2 text-sm font-medium text-slate-200">Hobby <span className="sr-only">required</span><select required value={hobby} onChange={(event) => { setHobby(event.target.value); markCardChanged(); }} className="min-h-11 w-full rounded-xl border border-white/10 bg-[#0a1120] px-3 text-base text-white outline-none focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/10"><option value="">Choose a hobby</option>{hobby && !hobbyOptions.includes(hobby) ? <option>{hobby}</option> : null}{hobbyOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className="grid min-w-0 gap-2 text-sm font-medium text-slate-200">Learner level<select value={level} onChange={(event) => { setLevel(event.target.value); markCardChanged(); }} className="min-h-11 w-full rounded-xl border border-white/10 bg-[#0a1120] px-3 text-base text-white outline-none focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/10">{levels.map((item) => <option key={item}>{item}</option>)}</select></label>
              </div>

              <label className="grid gap-2 text-sm font-medium text-slate-200">Motto <span className="text-xs font-normal text-slate-500">Optional</span><input maxLength={35} value={motto} onChange={(event) => { setMotto(event.target.value); markCardChanged(); }} placeholder={defaultMotto} className="min-h-11 w-full rounded-xl border border-white/10 bg-[#0a1120] px-3 text-base text-white outline-none placeholder:text-slate-600 focus:border-sky-300/60 focus:ring-2 focus:ring-sky-300/10" /><small className="text-right text-xs text-slate-500">{motto.length}/35</small></label>

              <fieldset><legend className="mb-3 text-sm font-semibold text-slate-200">Card colour <span className="text-xs font-normal text-slate-500">{selectedTheme}</span></legend><div className="grid grid-cols-5 gap-2">{VERIFIED_MEMBER_THEMES.map((theme) => <button key={theme.id} type="button" aria-label={theme.name} aria-pressed={cardColour === theme.id} onClick={() => { setCardColour(theme.id); markCardChanged(); }} className={`grid min-h-12 place-items-center rounded-xl border p-1 transition focus-visible:outline-2 focus-visible:outline-sky-300 ${cardColour === theme.id ? "border-sky-200 ring-2 ring-sky-300/30" : "border-white/10 hover:border-white/30"}`}><span className="grid size-8 place-items-center rounded-lg text-sm font-black text-white shadow" style={{ backgroundImage: themeSwatches[theme.id] }}>{cardColour === theme.id ? "✓" : ""}</span><span className="sr-only">{theme.name}</span></button>)}</div><p className="mt-2 text-xs text-slate-500">Choose a colour for your card design.</p></fieldset>

              {error ? <p className="rounded-xl border border-rose-300/20 bg-rose-300/[.06] p-3 text-sm leading-5 text-rose-200" role="alert">{error}</p> : null}
              {status ? <p className="rounded-xl border border-emerald-300/20 bg-emerald-300/[.06] p-3 text-sm leading-5 text-emerald-200" role="status">{status}</p> : null}
              <button type="submit" disabled={saving} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-bold text-white shadow-lg shadow-blue-950/20 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">{saving ? <><span className="size-4 animate-spin rounded-full border-2 border-white border-r-transparent" />Saving your card…</> : generated ? "Save card changes" : "Create my member card"}</button>
            </form>
          </section>
        </div> : null}
      </div>
    </main>
  );
}
