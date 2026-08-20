"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import toast from "react-hot-toast";

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [form, setForm] = useState({
    full_name: "",
    enrollment_number: "",
    phone_number: "",
    personal_email: "",
    display_name: "",
  });
  const [saving, setSaving] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.full_name || !form.enrollment_number || !form.phone_number) {
      toast.error("Full name, enrollment number, and phone number are required.");
      return;
    }
    if (!/^[0-9]{7,15}$/.test(form.phone_number.replace(/\s/g, ""))) {
      toast.error("Enter a valid phone number.");
      return;
    }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      router.push("/login");
      return;
    }
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      email: user.email,
      full_name: form.full_name,
      enrollment_number: form.enrollment_number,
      phone_number: form.phone_number,
      personal_email: form.personal_email || null,
      display_name: form.display_name || form.full_name.split(" ")[0],
      onboarding_complete: true,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Welcome to UniTrade!");
    router.push("/marketplace");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-white rounded-card shadow-card p-7">
        <h1 className="font-display text-xl font-bold text-navy-900">Complete your profile</h1>
        <p className="text-sm text-navy-700/60 mt-1">
          Your enrollment number and phone number stay private — only you can see them.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-navy-900">Full name</label>
            <input className="input-field mt-1.5" value={form.full_name}
              onChange={(e) => update("full_name", e.target.value)} required />
          </div>
          <div>
            <label className="text-sm font-medium text-navy-900">Display name (optional)</label>
            <input className="input-field mt-1.5" placeholder="Shown on your listings, e.g. 'Aarav S.'"
              value={form.display_name} onChange={(e) => update("display_name", e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium text-navy-900">Enrollment number</label>
            <input className="input-field mt-1.5" value={form.enrollment_number}
              onChange={(e) => update("enrollment_number", e.target.value)} required />
            <p className="text-xs text-navy-700/40 mt-1">Private. Never shown on listings.</p>
          </div>
          <div>
            <label className="text-sm font-medium text-navy-900">Phone number</label>
            <input className="input-field mt-1.5" value={form.phone_number}
              onChange={(e) => update("phone_number", e.target.value)} required />
            <p className="text-xs text-navy-700/40 mt-1">Private. Never shown on listings.</p>
          </div>
          <div>
            <label className="text-sm font-medium text-navy-900">Personal email (optional)</label>
            <input type="email" className="input-field mt-1.5" value={form.personal_email}
              onChange={(e) => update("personal_email", e.target.value)} />
          </div>
          <button type="submit" disabled={saving} className="btn-accent w-full mt-2">
            {saving ? "Saving…" : "Enter UniTrade"}
          </button>
        </form>
      </div>
    </main>
  );
}
