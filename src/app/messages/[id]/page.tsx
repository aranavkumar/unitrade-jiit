"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import type { Conversation, Message, TradeRequest } from "@/lib/supabase/types";
import { Send, Check, X, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import ConfirmDialog from "@/components/ConfirmDialog";

export default function ConversationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [userId, setUserId] = useState<string | null>(null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [tradeRequest, setTradeRequest] = useState<TradeRequest | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirmComplete, setConfirmComplete] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }
      setUserId(user.id);

      const { data: conv } = await supabase
        .from("conversations")
        .select(
          "*, listing:listings(*), buyer:public_profiles!conversations_buyer_id_fkey(*), seller:public_profiles!conversations_seller_id_fkey(*)"
        )
        .eq("id", params.id)
        .single();
      setConversation(conv as unknown as Conversation);

      if (conv?.trade_request_id) {
        const { data: tr } = await supabase
          .from("trade_requests")
          .select("*")
          .eq("id", conv.trade_request_id)
          .single();
        setTradeRequest(tr as TradeRequest);
      }

      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", params.id)
        .order("created_at", { ascending: true });
      setMessages(msgs ?? []);
      setLoading(false);
    }
    load();
  }, [params.id]);

  useEffect(() => {
    const channel = supabase
      .channel(`conversation-${params.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${params.id}` },
        (payload) => setMessages((prev) => [...prev, payload.new as Message])
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "trade_requests" },
        (payload) => {
          const updated = payload.new as TradeRequest;
          // Use functional update to avoid capturing stale tradeRequest in closure.
          setTradeRequest((current) => (current && updated.id === current.id ? updated : current));
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // Only re-subscribe when the conversation id changes, not when tradeRequest state changes.
  }, [params.id, supabase]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || !userId || !conversation) return;
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversation.id,
      sender_id: userId,
      body: body.trim(),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setBody("");
  }

  async function respondToTrade(status: "accepted" | "declined") {
    if (!tradeRequest) return;
    const { data, error } = await supabase
      .from("trade_requests")
      .update({ status })
      .eq("id", tradeRequest.id)
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    setTradeRequest(data as TradeRequest);
    toast.success(status === "accepted" ? "Trade accepted — arrange your meetup!" : "Trade declined");
  }

  async function markComplete() {
    if (!tradeRequest || !userId) return;
    const field = userId === tradeRequest.seller_id ? "seller_confirmed_completion" : "buyer_confirmed_completion";
    const { data, error } = await supabase
      .from("trade_requests")
      .update({ [field]: true })
      .eq("id", tradeRequest.id)
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    setTradeRequest(data as TradeRequest);
    setConfirmComplete(false);
    toast.success("Marked as complete on your side.");
  }

  async function cancelTrade() {
    if (!tradeRequest) return;
    const { data, error } = await supabase
      .from("trade_requests")
      .update({ status: "cancelled" })
      .eq("id", tradeRequest.id)
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    setTradeRequest(data as TradeRequest);
    setConfirmCancel(false);
    toast.success("Trade request cancelled.");
  }

  if (loading || !conversation) {
    return (
      <div className="min-h-screen bg-paper">
        <Navbar />
        <main className="mx-auto max-w-2xl px-4 py-8">
          <div className="skeleton h-96" />
        </main>
      </div>
    );
  }

  const isSeller = userId === conversation.seller_id;
  const other = isSeller ? conversation.buyer : conversation.seller;

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <Navbar />
      <main className="mx-auto max-w-2xl w-full px-4 py-6 flex-1 flex flex-col">
        <div className="bg-white border border-mist rounded-card p-4 flex items-center justify-between mb-4">
          <div>
            <div className="text-sm text-navy-700/50">Chatting with</div>
            <div className="font-medium text-navy-900">{other?.display_name ?? other?.full_name}</div>
          </div>
          <Link href={`/listing/${conversation.listing_id}`} className="text-sm text-gold-600 hover:underline">
            {conversation.listing?.title}
          </Link>
        </div>

        {tradeRequest && (
          <div className="bg-white border border-mist rounded-card p-4 mb-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-navy-900">Trade status</span>
              <span className="status-badge status-reserved capitalize">{tradeRequest.status}</span>
            </div>

            {tradeRequest.status === "pending" && isSeller && (
              <div className="flex gap-2 mt-3">
                <button onClick={() => respondToTrade("accepted")} className="btn-primary flex-1 !py-2 text-sm">
                  <Check className="h-4 w-4" /> Accept
                </button>
                <button onClick={() => respondToTrade("declined")} className="btn-ghost flex-1 !py-2 text-sm">
                  <X className="h-4 w-4" /> Decline
                </button>
              </div>
            )}

            {tradeRequest.status === "pending" && !isSeller && (
              <div className="flex gap-2 mt-3">
                <button onClick={() => setConfirmCancel(true)} className="btn-ghost flex-1 !py-2 text-sm">Cancel request</button>
              </div>
            )}

            {tradeRequest.status === "accepted" && (
              <div className="mt-3">
                <p className="text-xs text-navy-700/60 mb-2">
                  Arrange a campus meetup here. Once you've exchanged the item, confirm completion below.
                </p>
                <button onClick={() => setConfirmComplete(true)} className="btn-accent w-full !py-2 text-sm">
                  <CheckCircle2 className="h-4 w-4" /> Mark my side complete
                </button>
                <p className="text-xs text-navy-700/40 mt-2">
                  {tradeRequest.buyer_confirmed_completion && tradeRequest.seller_confirmed_completion
                    ? "Both sides confirmed — trade complete!"
                    : tradeRequest.buyer_confirmed_completion || tradeRequest.seller_confirmed_completion
                    ? "Waiting on the other side to confirm."
                    : "Neither side has confirmed yet."}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex-1 bg-white border border-mist rounded-card p-4 flex flex-col gap-3 overflow-y-auto max-h-[50vh] min-h-[300px]">
          {messages.length === 0 && (
            <p className="text-sm text-navy-700/40 text-center my-auto">No messages yet — say hello!</p>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`max-w-[75%] ${m.sender_id === userId ? "self-end" : "self-start"}`}>
              <div
                className={`rounded-2xl px-3.5 py-2 text-sm ${
                  m.sender_id === userId ? "bg-navy-900 text-paper" : "bg-mist text-navy-900"
                }`}
              >
                {m.body}
              </div>
              <div className="text-[10px] text-navy-700/40 mt-0.5 px-1">
                {format(new Date(m.created_at), "h:mm a")}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMessage} className="flex gap-2 mt-3">
          <input
            className="input-field flex-1"
            placeholder="Type a message…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button type="submit" className="btn-accent !px-4" aria-label="Send">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </main>

      <ConfirmDialog
        open={confirmComplete}
        title="Confirm trade completion"
        description="Only confirm after you've actually exchanged the item on campus. Once both sides confirm, the listing is marked sold."
        confirmLabel="Yes, mark complete"
        destructive={false}
        onCancel={() => setConfirmComplete(false)}
        onConfirm={markComplete}
      />
      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this trade request?"
        description="The seller will be notified that you've withdrawn your request."
        confirmLabel="Cancel request"
        onCancel={() => setConfirmCancel(false)}
        onConfirm={cancelTrade}
      />
    </div>
  );
}
