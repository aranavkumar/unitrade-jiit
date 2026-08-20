"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import EmptyState from "@/components/EmptyState";
import { MessageCircle } from "lucide-react";
import type { Conversation } from "@/lib/supabase/types";
import { formatDistanceToNow } from "date-fns";

export default function MessagesListPage() {
  const supabase = useMemo(() => createClient(), []);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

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
        .from("conversations")
        .select(
          "*, listing:listings(*), buyer:public_profiles!conversations_buyer_id_fkey(*), seller:public_profiles!conversations_seller_id_fkey(*), messages(body, created_at, sender_id, read_at)"
        )
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      const withLast = ((data ?? []) as any[]).map((c) => {
        const msgs = (c.messages ?? []).sort(
          (a: any, b: any) => +new Date(b.created_at) - +new Date(a.created_at)
        );
        return { ...c, last_message: msgs[0] };
      });
      setConversations(withLast as Conversation[]);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">Messages</h1>

        <div className="mt-6 space-y-2">
          {loading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-20" />)}

          {!loading && conversations.length === 0 && (
            <EmptyState
              title="No conversations yet"
              description="When you request to buy an item, or someone requests yours, the chat shows up here."
              icon={MessageCircle}
            />
          )}

          {!loading &&
            conversations.map((c) => {
              const otherIsBuyer = c.seller_id === userId;
              const other = otherIsBuyer ? c.buyer : c.seller;
              return (
                <Link
                  key={c.id}
                  href={`/messages/${c.id}`}
                  className="flex items-center gap-3 bg-white border border-mist rounded-card p-4 hover:border-gold-400/60 transition-colors"
                >
                  <div className="h-11 w-11 rounded-full bg-mist flex items-center justify-center font-display font-semibold text-navy-700">
                    {(other?.display_name ?? other?.full_name ?? "?")[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-navy-900 text-sm">{other?.display_name ?? other?.full_name}</span>
                      {c.last_message && (
                        <span className="text-xs text-navy-700/40">
                          {formatDistanceToNow(new Date(c.last_message.created_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-navy-700/60 truncate">{c.listing?.title}</p>
                    {c.last_message && (
                      <p className="text-xs text-navy-700/50 truncate mt-0.5">{c.last_message.body}</p>
                    )}
                  </div>
                </Link>
              );
            })}
        </div>
      </main>
    </div>
  );
}
