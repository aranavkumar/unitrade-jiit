"use client";

import Link from "next/link";
import { Star, Bookmark } from "lucide-react";
import type { Listing } from "@/lib/supabase/types";
import { listingImageUrl } from "@/lib/image-url";

const CATEGORY_LABEL: Record<string, string> = {
  books: "Books",
  stationery: "Stationery",
  hostel_essentials: "Hostel Essentials",
};

const STATUS_CLASS: Record<string, string> = {
  available: "status-available",
  reserved: "status-reserved",
  sold: "status-sold",
};

export default function ListingCard({
  listing,
  saved,
  onToggleSave,
}: {
  listing: Listing;
  saved?: boolean;
  onToggleSave?: (id: string) => void;
}) {
  const image = listing.listing_images?.[0];

  return (
    <div className="trade-ticket flex flex-col h-full">
      <Link href={`/listing/${listing.id}`} className="block">
        <div className="relative h-40 bg-mist">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listingImageUrl(image.storage_path)}
              alt={listing.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-navy-700/30 text-xs font-mono">
              No photo
            </div>
          )}
          <span className={`status-badge ${STATUS_CLASS[listing.status] ?? "status-available"} absolute top-2.5 right-2.5`}>
            {listing.status[0].toUpperCase() + listing.status.slice(1)}
          </span>
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <Link href={`/listing/${listing.id}`}>
          <h3 className="font-display font-semibold text-navy-900 leading-snug line-clamp-2 hover:underline">
            {listing.title}
          </h3>
        </Link>
        <div className="flex items-center gap-2 mt-1.5 text-xs text-navy-700/60">
          <span>{CATEGORY_LABEL[listing.category]}</span>
          <span aria-hidden>·</span>
          <span className="flex items-center gap-0.5">
            <Star className="h-3 w-3 fill-gold-500 text-gold-500" /> {listing.condition_rating}/5
          </span>
        </div>

        <div className="ticket-seam my-3" />

        <div className="flex items-end justify-between mt-auto">
          <div>
            <div className="font-display font-bold text-lg text-navy-900">₹{listing.price.toLocaleString("en-IN")}</div>
            <div className="text-xs text-navy-700/50">
              {listing.price_type === "negotiable" ? "Negotiable" : "Fixed price"}
            </div>
          </div>
          <div className="text-xs text-navy-700/60 text-right">
            {listing.seller?.display_name ?? listing.seller?.full_name?.split(" ")[0] ?? "Student"}
          </div>
        </div>

        <div className="flex gap-2 mt-3">
          <Link href={`/listing/${listing.id}`} className="btn-ghost flex-1 !py-2 text-xs">
            View details
          </Link>
          {onToggleSave && (
            <button
              onClick={() => onToggleSave(listing.id)}
              aria-label={saved ? "Remove from saved" : "Save item"}
              className={`btn-ghost !px-3 !py-2 ${saved ? "!bg-gold-400/15 !border-gold-400/40" : ""}`}
            >
              <Bookmark className={`h-4 w-4 ${saved ? "fill-gold-500 text-gold-500" : ""}`} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
