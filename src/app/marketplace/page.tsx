"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Listing, ListingCategory } from "@/lib/supabase/types";
import Navbar from "@/components/Navbar";
import ListingCard from "@/components/ListingCard";
import CardSkeleton from "@/components/CardSkeleton";
import EmptyState from "@/components/EmptyState";
import { Search, SlidersHorizontal } from "lucide-react";

const CATEGORIES: { value: "all" | ListingCategory; label: string }[] = [
  { value: "all", label: "All" },
  { value: "books", label: "Books" },
  { value: "stationery", label: "Stationery" },
  { value: "hostel_essentials", label: "Hostel Essentials" },
];

type SortKey = "newest" | "price_asc" | "price_desc";

export default function MarketplacePage() {
  const supabase = useMemo(() => createClient(), []);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | ListingCategory>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [negotiableOnly, setNegotiableOnly] = useState(false);
  const [minCondition, setMinCondition] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      let q = supabase
        .from("listings")
        .select("*, listing_images(*), seller:public_profiles!listings_seller_id_fkey(*)")
        .in("status", ["available", "reserved"])
        .order("created_at", { ascending: false });

      const { data, error } = await q;
      if (!error && data) setListings(data as unknown as Listing[]);

      if (user) {
        const { data: saved } = await supabase
          .from("saved_items")
          .select("listing_id")
          .eq("user_id", user.id);
        setSavedIds(new Set((saved ?? []).map((s) => s.listing_id)));
      }
      setLoading(false);
    }
    load();
  }, []);

  async function toggleSave(listingId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const next = new Set(savedIds);
    if (next.has(listingId)) {
      await supabase.from("saved_items").delete().eq("user_id", user.id).eq("listing_id", listingId);
      next.delete(listingId);
    } else {
      await supabase.from("saved_items").insert({ user_id: user.id, listing_id: listingId });
      next.add(listingId);
    }
    setSavedIds(next);
  }

  const filtered = useMemo(() => {
    let result = [...listings];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      result = result.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          (l.seller?.display_name ?? "").toLowerCase().includes(q) ||
          (l.seller?.full_name ?? "").toLowerCase().includes(q)
      );
    }
    if (category !== "all") result = result.filter((l) => l.category === category);
    if (minPrice) result = result.filter((l) => l.price >= Number(minPrice));
    if (maxPrice) result = result.filter((l) => l.price <= Number(maxPrice));
    if (negotiableOnly) result = result.filter((l) => l.price_type === "negotiable");
    if (minCondition > 0) result = result.filter((l) => l.condition_rating >= minCondition);

    if (sort === "price_asc") result.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") result.sort((a, b) => b.price - a.price);
    else result.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));

    return result;
  }, [listings, query, category, sort, minPrice, maxPrice, negotiableOnly, minCondition]);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-700/40" />
            <input
              className="input-field pl-10"
              placeholder="Search textbooks, calculators, hostel gear…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button onClick={() => setShowFilters((s) => !s)} className="btn-ghost">
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
          <select
            className="input-field sm:w-48"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => setCategory(c.value)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm border transition-colors ${
                category === c.value
                  ? "bg-navy-900 text-paper border-navy-900"
                  : "bg-white text-navy-800 border-mist hover:bg-mist/50"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {showFilters && (
          <div className="mt-4 grid sm:grid-cols-4 gap-3 bg-white border border-mist rounded-card p-4">
            <div>
              <label className="text-xs font-medium text-navy-700/60">Min price (₹)</label>
              <input className="input-field mt-1" type="number" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-navy-700/60">Max price (₹)</label>
              <input className="input-field mt-1" type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-navy-700/60">Min condition</label>
              <select className="input-field mt-1" value={minCondition} onChange={(e) => setMinCondition(Number(e.target.value))}>
                <option value={0}>Any</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n}+ stars</option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-navy-800">
                <input type="checkbox" checked={negotiableOnly} onChange={(e) => setNegotiableOnly(e.target.checked)} />
                Negotiable only
              </label>
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {loading &&
            Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}

          {!loading && filtered.length === 0 && (
            <div className="col-span-full">
              <EmptyState
                title="No listings found"
                description="Try a different search term, or clear your filters."
              />
            </div>
          )}

          {!loading &&
            filtered.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                saved={savedIds.has(listing.id)}
                onToggleSave={toggleSave}
              />
            ))}
        </div>
      </main>
    </div>
  );
}
