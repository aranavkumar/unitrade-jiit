"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import ListingCard from "@/components/ListingCard";
import CardSkeleton from "@/components/CardSkeleton";
import EmptyState from "@/components/EmptyState";
import type { Listing } from "@/lib/supabase/types";
import { Bookmark } from "lucide-react";
import Link from "next/link";

export default function CartPage() {
  const supabase = useMemo(() => createClient(), []);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from("saved_items")
        .select("listing:listings(*, listing_images(*), seller:public_profiles!listings_seller_id_fkey(*))")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setListings(((data ?? []) as any[]).map((row) => row.listing).filter(Boolean));
      setLoading(false);
    }
    load();
  }, []);

  async function unsave(listingId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("saved_items").delete().eq("user_id", user.id).eq("listing_id", listingId);
    setListings((prev) => prev.filter((l) => l.id !== listingId));
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">Saved items</h1>
        <p className="text-sm text-navy-700/60 mt-1">Items you've bookmarked to buy later.</p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading && Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}
          {!loading && listings.length === 0 && (
            <div className="col-span-full">
              <EmptyState
                title="No saved items"
                description="Bookmark listings from the marketplace to find them here later."
                icon={Bookmark}
                action={<Link href="/marketplace" className="btn-accent">Browse marketplace</Link>}
              />
            </div>
          )}
          {!loading &&
            listings.map((l) => (
              <ListingCard key={l.id} listing={l} saved onToggleSave={unsave} />
            ))}
        </div>
      </main>
    </div>
  );
}
