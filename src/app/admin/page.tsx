"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import EmptyState from "@/components/EmptyState";
import { ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";

interface ReportRow {
  id: string;
  target_type: "listing" | "user";
  reason: string;
  status: string;
  created_at: string;
  listing_id: string | null;
  reported_user_id: string | null;
  reporter: { display_name: string | null; full_name: string } | null;
  listing: { title: string } | null;
  reported_user: { display_name: string | null; full_name: string } | null;
}

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), []);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"open" | "resolved" | "all">("open");

  useEffect(() => {
    async function load() {
      setLoading(true);
      let q = supabase
        .from("reports")
        .select(
          "*, reporter:public_profiles!reports_reporter_id_fkey(*), listing:listings(title), reported_user:public_profiles!reports_reported_user_id_fkey(*)"
        )
        .order("created_at", { ascending: false });
      if (filter !== "all") q = q.eq("status", filter);
      const { data, error } = await q;
      if (error) {
        toast.error("Admin access required — this account isn't an admin.");
        setLoading(false);
        return;
      }
      setReports((data ?? []) as unknown as ReportRow[]);
      setLoading(false);
    }
    load();
  }, [filter, supabase]);

  async function resolve(id: string) {
    const { error } = await supabase.from("reports").update({ status: "resolved" }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setReports((prev) => prev.filter((r) => r.id !== id));
    toast.success("Report resolved");
  }

  async function removeListing(listingId: string | null) {
    if (!listingId) return;
    const { error } = await supabase.from("listings").update({ status: "removed" }).eq("id", listingId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Listing removed from marketplace");
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">Moderation</h1>
        <p className="text-sm text-navy-700/60 mt-1">Reported listings and users, for JIIT UniTrade admins.</p>

        <div className="flex gap-2 mt-4">
          {(["open", "resolved", "all"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-4 py-1.5 text-sm border capitalize ${filter === f ? "bg-navy-900 text-paper border-navy-900" : "bg-white border-mist text-navy-800"}`}>
              {f}
            </button>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          {loading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24" />)}

          {!loading && reports.length === 0 && (
            <EmptyState title="No reports" description="Nothing needs your attention right now." icon={ShieldAlert} />
          )}

          {!loading &&
            reports.map((r) => (
              <div key={r.id} className="bg-white border border-mist rounded-card p-4">
                <div className="flex items-center justify-between">
                  <span className="status-badge status-reserved capitalize">{r.target_type} report</span>
                  <span className="text-xs text-navy-700/40">{format(new Date(r.created_at), "d MMM, h:mm a")}</span>
                </div>
                <p className="text-sm text-navy-900 mt-2">{r.reason}</p>
                <p className="text-xs text-navy-700/50 mt-1">
                  Reported by {r.reporter?.display_name ?? r.reporter?.full_name}
                  {r.listing && <> · Listing: {r.listing.title}</>}
                  {r.reported_user && <> · User: {r.reported_user.display_name ?? r.reported_user.full_name}</>}
                </p>
                <div className="flex gap-2 mt-3">
                  {r.listing_id && (
                    <button onClick={() => removeListing(r.listing_id)} className="btn-ghost !py-1.5 text-xs">Remove listing</button>
                  )}
                  {r.status === "open" && (
                    <button onClick={() => resolve(r.id)} className="btn-primary !py-1.5 text-xs">Mark resolved</button>
                  )}
                </div>
              </div>
            ))}
        </div>
      </main>
    </div>
  );
}
