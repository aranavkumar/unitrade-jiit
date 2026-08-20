"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import toast from "react-hot-toast";
import { Star, UploadCloud, X } from "lucide-react";
import type { ListingCategory, PriceType } from "@/lib/supabase/types";

const CATEGORY_OPTIONS: { value: ListingCategory; label: string }[] = [
  { value: "books", label: "Books" },
  { value: "stationery", label: "Stationery" },
  { value: "hostel_essentials", label: "Hostel Essentials" },
];

export default function SellPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ListingCategory>("books");
  const [price, setPrice] = useState("");
  const [priceType, setPriceType] = useState<PriceType>("fixed");
  const [condition, setCondition] = useState(5);
  const [isFunctional, setIsFunctional] = useState(true);
  const [hasDefects, setHasDefects] = useState(false);
  const [accessoriesIncluded, setAccessoriesIncluded] = useState(true);
  const [immediatelyUsable, setImmediatelyUsable] = useState(true);
  const [files, setFiles] = useState<File[]>([]);

  function onFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    setFiles((prev) => [...prev, ...selected].slice(0, 6));
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !price || files.length === 0) {
      toast.error("Fill in all required fields and add at least one photo.");
      return;
    }
    const priceNum = Number(price);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      toast.error("Enter a valid price.");
      return;
    }

    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSubmitting(false);
      router.push("/login");
      return;
    }

    const { data: listing, error } = await supabase
      .from("listings")
      .insert({
        seller_id: user.id,
        title: title.trim(),
        description: description.trim(),
        category,
        price: priceNum,
        price_type: priceType,
        condition_rating: condition,
        is_functional: isFunctional,
        has_visible_defects: hasDefects,
        accessories_included: accessoriesIncluded,
        immediately_usable: immediatelyUsable,
        status: "available",
      })
      .select()
      .single();

    if (error || !listing) {
      setSubmitting(false);
      toast.error(error?.message ?? "Could not create listing.");
      return;
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const path = `${user.id}/${listing.id}/${Date.now()}-${i}-${file.name}`;
      const { error: uploadError } = await supabase.storage.from("listing-images").upload(path, file);
      if (!uploadError) {
        await supabase.from("listing_images").insert({ listing_id: listing.id, storage_path: path, position: i });
      }
    }

    setSubmitting(false);
    toast.success("Listing created!");
    router.push(`/listing/${listing.id}`);
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">Sell an item</h1>
        <p className="text-sm text-navy-700/60 mt-1">
          Only fellow verified JIIT students will see this listing.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-6">
          <section className="bg-white rounded-card border border-mist p-5 space-y-4">
            <h2 className="font-display font-semibold text-navy-900 text-sm">Basics</h2>

            <div>
              <label className="text-sm font-medium text-navy-900">Category</label>
              <div className="flex gap-2 mt-1.5">
                {CATEGORY_OPTIONS.map((c) => (
                  <button
                    type="button"
                    key={c.value}
                    onClick={() => setCategory(c.value)}
                    className={`rounded-full px-4 py-1.5 text-sm border ${
                      category === c.value ? "bg-navy-900 text-paper border-navy-900" : "bg-white border-mist"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-navy-900">Item name</label>
              <input className="input-field mt-1.5" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div>
              <label className="text-sm font-medium text-navy-900">Description</label>
              <textarea className="input-field mt-1.5 min-h-28" value={description} onChange={(e) => setDescription(e.target.value)} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-navy-900">Price (₹)</label>
                <input className="input-field mt-1.5" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} required />
              </div>
              <div>
                <label className="text-sm font-medium text-navy-900">Price type</label>
                <select className="input-field mt-1.5" value={priceType} onChange={(e) => setPriceType(e.target.value as PriceType)}>
                  <option value="fixed">Fixed Price</option>
                  <option value="negotiable">Negotiable</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-navy-900">Condition rating</label>
              <div className="flex gap-1 mt-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setCondition(n)} aria-label={`${n} stars`}>
                    <Star className={`h-6 w-6 ${n <= condition ? "fill-gold-500 text-gold-500" : "text-mist"}`} />
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-white rounded-card border border-mist p-5 space-y-3">
            <h2 className="font-display font-semibold text-navy-900 text-sm">Item condition checklist</h2>
            <ChecklistRow label="Is the item fully functional?" value={isFunctional} onChange={setIsFunctional} />
            <ChecklistRow label="Are there visible defects?" value={hasDefects} onChange={setHasDefects} />
            <ChecklistRow label="Are all important parts/accessories included?" value={accessoriesIncluded} onChange={setAccessoriesIncluded} />
            <ChecklistRow label="Is the item usable immediately?" value={immediatelyUsable} onChange={setImmediatelyUsable} />
          </section>

          <section className="bg-white rounded-card border border-mist p-5 space-y-3">
            <h2 className="font-display font-semibold text-navy-900 text-sm">Photos (at least 1, up to 6)</h2>
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-mist rounded-xl h-28 cursor-pointer hover:border-gold-400 transition-colors">
              <UploadCloud className="h-5 w-5 text-navy-700/40" />
              <span className="text-xs text-navy-700/50">Click to upload photos</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={onFilesSelected} />
            </label>
            {files.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {files.map((f, i) => (
                  <div key={i} className="relative h-20 rounded-lg overflow-hidden bg-mist">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={URL.createObjectURL(f)} alt="" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => removeFile(i)} className="absolute top-1 right-1 bg-navy-950/70 rounded-full p-0.5">
                      <X className="h-3 w-3 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <button type="submit" disabled={submitting} className="btn-accent w-full">
            {submitting ? "Publishing…" : "Publish listing"}
          </button>
        </form>
      </main>
    </div>
  );
}

function ChecklistRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-navy-800">{label}</span>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`rounded-full px-3 py-1 text-xs border ${value ? "bg-navy-900 text-paper border-navy-900" : "bg-white border-mist text-navy-700"}`}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`rounded-full px-3 py-1 text-xs border ${!value ? "bg-navy-900 text-paper border-navy-900" : "bg-white border-mist text-navy-700"}`}
        >
          No
        </button>
      </div>
    </div>
  );
}
