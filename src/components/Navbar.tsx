"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Search, ShoppingBag, MessageCircle, User, PlusCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const TABS = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/cart", label: "Saved" },
  { href: "/orders", label: "Trades" },
  { href: "/messages", label: "Messages" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadUnread() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null);
      if (active) setUnread(count ?? 0);
    }
    loadUnread();
    const channel = supabase
      .channel("navbar-notifications")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, loadUnread)
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-navy-950 text-paper">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center gap-6">
        <Link href="/marketplace" className="flex items-baseline gap-1.5 shrink-0">
          <span className="font-display font-bold text-lg">UniTrade</span>
          <span className="hidden sm:inline text-[10px] text-gold-400 font-mono">JIIT</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`px-3 py-2 rounded-full transition-colors ${
                pathname.startsWith(t.href) ? "bg-paper/10 text-paper" : "text-paper/60 hover:text-paper"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="flex-1" />

        <Link href="/sell" className="btn-accent !py-2 !px-4 text-sm hidden sm:inline-flex">
          <PlusCircle className="h-4 w-4" /> Sell Now
        </Link>

        <Link href="/messages" className="relative text-paper/80 hover:text-paper" aria-label="Messages">
          <MessageCircle className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-gold-500 text-navy-950 text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>

        <Link href="/cart" className="text-paper/80 hover:text-paper" aria-label="Saved items">
          <ShoppingBag className="h-5 w-5" />
        </Link>

        <Link href="/profile" className="text-paper/80 hover:text-paper" aria-label="Profile">
          <User className="h-5 w-5" />
        </Link>
      </div>

      <nav className="md:hidden flex items-center gap-1 px-4 pb-3 text-xs overflow-x-auto">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={`px-3 py-1.5 rounded-full whitespace-nowrap ${
              pathname.startsWith(t.href) ? "bg-paper/10 text-paper" : "text-paper/60"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
