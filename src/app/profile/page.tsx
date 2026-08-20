"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import ConfirmDialog from "@/components/ConfirmDialog";
import { listingImageUrl } from "@/lib/image-url";
import EmptyState from "@/components/EmptyState";
import type { Listing, Profile } from "@/lib/supabase/types";
import toast from "react-hot-toast";
import { LogOut, Package, Pause, Play, Trash2, CheckCircle } from "lucide-react";
import Link from "next/link";

type Tab = "info" | "listings" | "logout";

export default function ProfilePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<Tab>("info");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      setProfile(p);

      const { data: l } = await supabase
        .from("listings")
        .select("*, listing_images(*)")
        .eq("seller_id", user.id)
        .order("created_at", { ascending: false });
      setListings((l ?? []) as unknown as Listing[]);
      setLoading(false);
    }
    load();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: profile.full_name,
        display_name: profile.display_name,
        phone_number: profile.phone_number,
        personal_email: profile.personal_email,
      })
      .eq("id", profile.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Profile updated");
  }

  async function updateListingStatus(id: string, status: Listing["status"]) {
    const { error } = await supabase.from("listings").update({ status }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setListings((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    toast.success(`Listing marked ${status}`);
  }

  async function deleteListing() {
    if (!deleteTarget) return;
    const { error } = await supabase.from("listings").delete().eq("id", deleteTarget);
    if (error) {
      toast.error(error.message);
      return;
    }
    setListings((prev) => prev.filter((l) => l.id !== deleteTarget));
    setDeleteTarget(null);
    toast.success("Listing deleted");
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-paper">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-8">
          <div className="skeleton h-64" />
        </main>
      </div>
    );
  }

  const grouped = {
    active: listings.filter((l) => l.status === "available"),
    paused: listings.filter((l) => l.status === "paused"),
    reserved: listings.filter((l) => l.status === "reserved"),
    sold: listings.filter((l) => l.status === "sold"),
  };

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">Your profile</h1>

        <div className="flex gap-2 mt-4">
          {([
            ["info", "Profile info"],
            ["listings", "My listings"],
            ["logout", "Logout"],
          ] as [Tab, string][]).map(([value, label]) => (
            <button
              key={value}
              onClick={() => (value === "logout" ? logout() : setTab(value))}
              className={`rounded-full px-4 py-1.5 text-sm border ${
                tab === value ? "bg-navy-900 text-paper border-navy-900" : "bg-white border-mist text-navy-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "info" && (
          <form onSubmit={saveProfile} className="mt-6 bg-white border border-mist rounded-card p-5 space-y-4 max-w-md">
            <p className="text-xs text-navy-700/50 -mt-1">
              Only you can see this information. It's never shown on your listings.
            </p>
            <div>
              <label className="text-sm font-medium text-navy-900">Full name</label>
              <input className="input-field mt-1.5" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium text-navy-900">Display name</label>
              <input className="input-field mt-1.5" value={profile.display_name ?? ""} onChange={(e) => setProfile({ ...profile, display_name: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium text-navy-900">Enrollment number</label>
              <input className="input-field mt-1.5 bg-mist/40" value={profile.enrollment_number} disabled />
            </div>
            <div>
              <label className="text-sm font-medium text-navy-900">Phone number</label>
              <input className="input-field mt-1.5" value={profile.phone_number} onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium text-navy-900">Personal email</label>
              <input className="input-field mt-1.5" value={profile.personal_email ?? ""} onChange={(e) => setProfile({ ...profile, personal_email: e.target.value })} />
            </div>
            <button type="submit" disabled={saving} className="btn-accent w-full">{saving ? "Saving…" : "Save changes"}</button>
          </form>
        )}

        {tab === "listings" && (
          <div className="mt-6 space-y-6">
            {listings.length === 0 && (
              <EmptyState
                title="No items on sale yet"
                description="List your first item and it'll show up here."
                icon={Package}
                action={<Link href="/sell" className="btn-accent">Sell an item</Link>}
              />
            )}
            {Object.entries(grouped).map(([group, items]) =>
              items.length > 0 ? (
                <div key={group}>
                  <h2 className="font-display font-semibold text-sm text-navy-700/70 capitalize mb-2">{group} ({items.length})</h2>
                  <div className="space-y-2">
                    {items.map((l) => (
                      <div key={l.id} className="flex items-center gap-3 bg-white border border-mist rounded-card p-3">
                        <div className="h-12 w-12 rounded-lg bg-mist overflow-hidden shrink-0">
                          {l.listing_images?.[0] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={listingImageUrl(l.listing_images[0].storage_path)} alt="" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link href={`/listing/${l.id}`} className="font-medium text-navy-900 text-sm truncate hover:underline block">{l.title}</Link>
                          <div className="text-xs text-navy-700/50">₹{l.price.toLocaleString("en-IN")}</div>
                        </div>
                        <div className="flex gap-1.5">
                          {l.status === "available" && (
                            <button onClick={() => updateListingStatus(l.id, "paused")} className="btn-ghost !p-2" aria-label="Pause"><Pause className="h-4 w-4" /></button>
                          )}
                          {l.status === "paused" && (
                            <button onClick={() => updateListingStatus(l.id, "available")} className="btn-ghost !p-2" aria-label="Resume"><Play className="h-4 w-4" /></button>
                          )}
                          {(l.status === "available" || l.status === "reserved") && (
                            <button onClick={() => updateListingStatus(l.id, "sold")} className="btn-ghost !p-2" aria-label="Mark sold"><CheckCircle className="h-4 w-4" /></button>
                          )}
                          <button onClick={() => setDeleteTarget(l.id)} className="btn-ghost !p-2 !text-red-600" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null
            )}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this listing?"
        description="This can't be undone. Any pending trade requests for it will also be removed."
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteListing}
      />
    </div>
  );
}
