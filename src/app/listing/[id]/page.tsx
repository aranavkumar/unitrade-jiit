"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import type { Listing } from "@/lib/supabase/types";
import { listingImageUrl } from "@/lib/image-url";
import { Star, Flag, Bookmark, ShieldAlert, Check, X as XIcon } from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";
import ConfirmDialog from "@/components/ConfirmDialog";

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [saved, setSaved] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [offerMessage, setOfferMessage] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id ?? null);

      const { data, error } = await supabase
        .from("listings")
        .select("*, listing_images(*), seller:public_profiles!listings_seller_id_fkey(*)")
        .eq("id", params.id)
        .single();

      if (!error) setListing(data as unknown as Listing);

      if (user) {
        const { data: savedRow } = await supabase
          .from("saved_items")
          .select("listing_id")
          .eq("user_id", user.id)
          .eq("listing_id", params.id)
          .maybeSingle();
        setSaved(!!savedRow);
      }
      setLoading(false);
    }
    load();
  }, [params.id]);

  async function toggleSave() {
    if (!userId || !listing) return;
    if (saved) {
      await supabase.from("saved_items").delete().eq("user_id", userId).eq("listing_id", listing.id);
      setSaved(false);
      toast.success("Removed from saved items");
    } else {
      await supabase.from("saved_items").insert({ user_id: userId, listing_id: listing.id });
      setSaved(true);
      toast.success("Saved");
    }
  }

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!listing || !userId) return;
    if (userId === listing.seller_id) {
      toast.error("You can't request your own listing.");
      return;
    }
    setSubmittingRequest(true);

    const { data: tradeRequest, error } = await supabase
      .from("trade_requests")
      .insert({
        listing_id: listing.id,
        buyer_id: userId,
        seller_id: listing.seller_id,
        opening_message: offerMessage || null,
        offered_price: listing.price_type === "negotiable" && offerPrice ? Number(offerPrice) : null,
      })
      .select()
      .single();

    if (error || !tradeRequest) {
      setSubmittingRequest(false);
      toast.error(error?.message ?? "Could not send request.");
      return;
    }

    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .insert({
        listing_id: listing.id,
        trade_request_id: tradeRequest.id,
        buyer_id: userId,
        seller_id: listing.seller_id,
      })
      .select()
      .single();

    if (!convError && conversation && offerMessage) {
      await supabase.from("messages").insert({
        conversation_id: conversation.id,
        sender_id: userId,
        body: offerMessage,
      });
    }

    setSubmittingRequest(false);
    toast.success("Request sent to seller!");
    router.push("/messages");
  }

  async function submitReport() {
    if (!userId || !listing || !reportReason.trim()) {
      toast.error("Please describe the issue.");
      return;
    }
    const { error } = await supabase.from("reports").insert({
      reporter_id: userId,
      target_type: "listing",
      listing_id: listing.id,
      reported_user_id: listing.seller_id,
      reason: reportReason.trim(),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setShowReport(false);
    setReportReason("");
    toast.success("Report submitted. Our moderators will review it.");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-paper">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-8">
          <div className="skeleton h-80 w-full" />
        </main>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-paper">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-16 text-center text-navy-700/60">
          Listing not found.
        </main>
      </div>
    );
  }

  const images = listing.listing_images ?? [];
  const isOwner = userId === listing.seller_id;
  const canRequest = !isOwner && listing.status === "available";

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 grid md:grid-cols-2 gap-8">
        <div>
          <div className="rounded-card overflow-hidden bg-mist h-80">
            {images.length > 0 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={listingImageUrl(images[activeImage].storage_path)} alt={listing.title} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-navy-700/30 text-sm">No photo available</div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 mt-3">
              {images.map((img, i) => (
                <button key={img.id} onClick={() => setActiveImage(i)} className={`h-16 w-16 rounded-lg overflow-hidden border-2 ${i === activeImage ? "border-gold-500" : "border-transparent"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={listingImageUrl(img.storage_path)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className={`status-badge status-${listing.status === "reserved" ? "reserved" : listing.status === "sold" ? "sold" : "available"}`}>
                {listing.status[0].toUpperCase() + listing.status.slice(1)}
              </span>
              <h1 className="font-display text-2xl font-bold text-navy-900 mt-2">{listing.title}</h1>
            </div>
            {userId && !isOwner && (
              <button onClick={toggleSave} className={`btn-ghost !p-2.5 ${saved ? "!bg-gold-400/15 !border-gold-400/40" : ""}`} aria-label="Save item">
                <Bookmark className={`h-4 w-4 ${saved ? "fill-gold-500 text-gold-500" : ""}`} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 mt-3 text-sm text-navy-700/60">
            <span>{listing.category.replace("_", " ")}</span>
            <span aria-hidden>·</span>
            <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" /> {listing.condition_rating}/5</span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-navy-900">₹{listing.price.toLocaleString("en-IN")}</span>
            <span className="text-sm text-navy-700/50">{listing.price_type === "negotiable" ? "Negotiable" : "Fixed price"}</span>
          </div>

          <p className="mt-4 text-navy-800 leading-relaxed whitespace-pre-wrap">{listing.description}</p>

          <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
            <ConditionFact label="Fully functional" value={listing.is_functional} />
            <ConditionFact label="Visible defects" value={listing.has_visible_defects} invert />
            <ConditionFact label="Accessories included" value={listing.accessories_included} />
            <ConditionFact label="Usable immediately" value={listing.immediately_usable} />
          </div>

          <div className="mt-5 rounded-xl bg-white border border-mist p-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-navy-900">{listing.seller?.display_name ?? listing.seller?.full_name}</div>
              <div className="text-xs text-navy-700/50">
                Joined {listing.seller?.created_at ? format(new Date(listing.seller.created_at), "MMM yyyy") : ""}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-gold-400/10 border border-gold-400/30 p-3 text-xs text-navy-800 flex gap-2">
            <ShieldAlert className="h-4 w-4 text-gold-600 shrink-0" />
            Pickup and payment are arranged directly between students, in person, on campus. UniTrade
            does not process payments and never shares phone numbers or personal emails.
          </div>

          <div className="mt-5 flex gap-3">
            {isOwner ? (
              <button onClick={() => router.push(`/profile`)} className="btn-primary flex-1">Manage this listing</button>
            ) : canRequest ? (
              userId ? (
                <button onClick={() => setShowRequestForm((s) => !s)} className="btn-accent flex-1">Request to buy</button>
              ) : (
                <button onClick={() => router.push("/login")} className="btn-accent flex-1">Sign in to request</button>
              )
            ) : (
              <button disabled className="btn-ghost flex-1">Not available</button>
            )}
            {userId && !isOwner && (
              <button onClick={() => setShowReport(true)} className="btn-ghost !px-3" aria-label="Report listing">
                <Flag className="h-4 w-4" />
              </button>
            )}
          </div>

          {showRequestForm && (
            <form onSubmit={submitRequest} className="mt-4 bg-white border border-mist rounded-card p-4 space-y-3">
              <div>
                <label className="text-sm font-medium text-navy-900">Message to seller (optional)</label>
                <textarea className="input-field mt-1.5" value={offerMessage} onChange={(e) => setOfferMessage(e.target.value)} placeholder="Hi! Is this still available?" />
              </div>
              {listing.price_type === "negotiable" && (
                <div>
                  <label className="text-sm font-medium text-navy-900">Your offer (₹, optional)</label>
                  <input className="input-field mt-1.5" type="number" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} />
                </div>
              )}
              <button type="submit" disabled={submittingRequest} className="btn-accent w-full">
                {submittingRequest ? "Sending…" : "Send request"}
              </button>
            </form>
          )}
        </div>
      </main>

      {showReport && (
        <div className="fixed inset-0 z-50 bg-navy-950/50 flex items-center justify-center px-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-card shadow-card max-w-sm w-full p-6">
            <h2 className="font-display font-semibold text-navy-900">Report this listing</h2>
            <p className="text-sm text-navy-700/60 mt-1.5">
              Tell us what's wrong — a prohibited item, a scam, or anything unsafe.
            </p>
            <textarea
              className="input-field mt-3 min-h-24"
              placeholder="Describe the issue…"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setShowReport(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={submitReport} className="btn-primary flex-1">Submit report</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ConditionFact({ label, value, invert = false }: { label: string; value: boolean; invert?: boolean }) {
  const positive = invert ? !value : value;
  return (
    <div className="flex items-center gap-2 text-navy-700">
      {positive ? <Check className="h-4 w-4 text-emerald-600" /> : <XIcon className="h-4 w-4 text-red-400" />}
      {label}
    </div>
  );
}
