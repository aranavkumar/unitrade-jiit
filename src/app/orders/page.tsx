"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import EmptyState from "@/components/EmptyState";
import type { TradeRequest } from "@/lib/supabase/types";
import { Package } from "lucide-react";
import { format } from "date-fns";
import { listingImageUrl } from "@/lib/image-url";

const STATUS_CLASS: Record<string, string> = {
  pending: "status-reserved",
  accepted: "status-available",
  completed: "status-sold",
  declined: "status-sold",
  cancelled: "status-sold",
};

export default function OrdersPage() {
  const supabase = useMemo(() => createClient(), []);
  const [userId, setUserId] = useState<string | null>(null);
  const [tab, setTab] = useState<"buying" | "selling">("buying");
  const [requests, setRequests] = useState<TradeRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);
      const { data } = await supabase
        .from("trade_requests")
        .select(
          "*, listing:listings(*, listing_images(*)), buyer:public_profiles!trade_requests_buyer_id_fkey(*), seller:public_profiles!trade_requests_seller_id_fkey(*)"
        )
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order("created_at", { ascending: false });
      setRequests((data ?? []) as unknown as TradeRequest[]);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = requests.filter((r) => (tab === "buying" ? r.buyer_id === userId : r.seller_id === userId));

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">Trades</h1>

        <div className="flex gap-2 mt-4">
          {(["buying", "selling"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-1.5 text-sm border ${
                tab === t ? "bg-navy-900 text-paper border-navy-900" : "bg-white border-mist text-navy-800"
              }`}
            >
              {t === "buying" ? "Buying" : "Selling"}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          {loading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24" />)}

          {!loading && filtered.length === 0 && (
            <EmptyState
              title={tab === "buying" ? "No purchase requests yet" : "No trade requests yet"}
              description="Trade requests you send or receive will show up here."
              icon={Package}
            />
          )}

          {!loading &&
            filtered.map((r) => {
              const img = r.listing?.listing_images?.[0];
              const counterparty = tab === "buying" ? r.seller : r.buyer;
              return (
                <Link
                  key={r.id}
                  href="/messages"
                  className="flex items-center gap-3 bg-white border border-mist rounded-card p-4 hover:border-gold-400/60"
                >
                  <div className="h-14 w-14 rounded-lg bg-mist overflow-hidden shrink-0">
                    {img && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={listingImageUrl(img.storage_path)} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-navy-900 text-sm truncate">{r.listing?.title}</div>
                    <div className="text-xs text-navy-700/50 mt-0.5">
                      {tab === "buying" ? "Seller" : "Buyer"}: {counterparty?.display_name ?? counterparty?.full_name} · {format(new Date(r.created_at), "d MMM")}
                    </div>
                  </div>
                  <span className={`status-badge ${STATUS_CLASS[r.status]} capitalize`}>{r.status}</span>
                </Link>
              );
            })}
        </div>
      </main>
    </div>
  );
}
