import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpen, CircleDollarSign, Clock3, Laptop, MapPin, Recycle, ShieldCheck } from "lucide-react";

const categories = [
  { label: "Books & notes", icon: BookOpen },
  { label: "Lab & tech", icon: Laptop },
  { label: "Hostel essentials", icon: MapPin },
  { label: "Cycles & accessories", icon: Recycle },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-navy-950 text-paper">
      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-baseline gap-2"><span className="font-display text-xl font-bold tracking-tight">UniTrade</span><span className="font-mono text-xs text-gold-400">For JIIT Noida</span></div>
        <nav className="flex items-center gap-4"><Link href="#why-unitrade" className="hidden text-sm text-paper/70 hover:text-paper sm:block">Why UniTrade</Link><Link href="/login" className="text-sm text-paper/80 hover:text-paper">Sign in</Link><Link href="/login" className="btn-accent">Join UniTrade</Link></nav>
      </header>

      <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-14">
        <div className="absolute -top-24 right-0 h-80 w-80 rounded-full bg-gold-400/10 blur-3xl" />
        <div className="relative grid items-center gap-12 md:grid-cols-[1.05fr_.95fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 font-mono text-xs text-gold-400"><BadgeCheck className="h-3.5 w-3.5" /> Verified JIIT students only</span>
            <h1 className="mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.08] md:text-6xl">Buy smarter. Sell faster. <span className="text-gold-400">Keep it on campus.</span></h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-paper/70">UniTrade is JIIT Noida&apos;s private marketplace for the things students actually need - textbooks, lab gear, electronics, cycles, hostel essentials, and more.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link href="/login" className="btn-accent">Explore the marketplace <ArrowRight className="h-4 w-4" /></Link><Link href="/login" className="btn-ghost !border-paper/20 !bg-transparent !text-paper hover:!bg-paper/10">Sell something</Link></div>
            <p className="mt-4 flex items-center gap-2 text-xs text-paper/50"><ShieldCheck className="h-3.5 w-3.5 text-gold-400" /> Sign in using your @mail.jiit.ac.in email.</p>
          </div>

          <div className="trade-ticket relative mx-auto w-full max-w-md !bg-paper text-navy-900 shadow-2xl">
            <div className="p-5"><div className="flex items-center justify-between"><span className="status-badge status-available">Available on campus</span><span className="font-mono text-xs text-navy-700/50">JIIT • Sectors 62 & 128</span></div>
              <div className="mt-5 rounded-2xl bg-gradient-to-br from-gold-400/25 via-mist to-navy-900/10 p-5"><div className="grid grid-cols-2 gap-3">{categories.map(({ label, icon: Icon }) => <div key={label} className="rounded-xl bg-white/80 p-3 shadow-sm"><Icon className="h-4 w-4 text-gold-600" /><p className="mt-2 text-xs font-medium text-navy-800">{label}</p></div>)}</div></div>
              <h2 className="mt-5 font-display text-xl font-semibold">Everything useful stays in circulation.</h2><p className="mt-2 text-sm leading-relaxed text-navy-700/65">Find what you need from fellow students, or give an unused item its next owner.</p>
            </div>
            <div className="ticket-seam" />
            <div className="grid grid-cols-3 gap-3 p-5 text-center"><Metric title="Verified" text="students" /><Metric title="No shipping" text="campus pickup" /><Metric title="Better value" text="for everyone" /></div>
          </div>
        </div>
      </section>

      <section id="why-unitrade" className="border-y border-paper/10 bg-paper/[0.035]"><div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-3"><Benefit icon={ShieldCheck} title="A marketplace you can trust" text="Every member is verified through their JIIT college email, so you trade with students - not strangers." /><Benefit icon={Clock3} title="Skip delivery delays" text="Find an item nearby, chat with the seller, and arrange a simple on-campus handover." /><Benefit icon={Recycle} title="Make campus more circular" text="Recover value from unused items, get pre-owned essentials for less, and reduce waste together." /></div></section>

      <section className="mx-auto max-w-6xl px-6 py-16 text-center"><p className="font-mono text-xs uppercase tracking-[0.18em] text-gold-400">Built around student life</p><h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">The campus marketplace gap, solved.</h2><p className="mx-auto mt-4 max-w-2xl text-paper/65">Search relevant listings, talk directly to sellers, negotiate when it makes sense, and meet where you already are.</p><div className="mt-8 flex flex-wrap justify-center gap-3 text-sm text-paper/75"><Pill>Books & stationery</Pill><Pill>Lab equipment</Pill><Pill>Electronic items</Pill><Pill>Hostel essentials</Pill><Pill>College accessories</Pill></div><Link href="/login" className="btn-accent mt-9 inline-flex">Explore the marketplace <CircleDollarSign className="h-4 w-4" /></Link></section>
    </main>
  );
}

function Metric({ title, text }: { title: string; text: string }) { return <div><p className="font-display font-bold text-navy-900">{title}</p><p className="mt-1 text-[11px] text-navy-700/55">{text}</p></div>; }
function Pill({ children }: { children: React.ReactNode }) { return <span className="rounded-full border border-paper/15 px-4 py-2">{children}</span>; }
function Benefit({ icon: Icon, title, text }: { icon: typeof ShieldCheck; title: string; text: string }) { return <div><Icon className="h-5 w-5 text-gold-400" /><h3 className="mt-3 font-display text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-paper/60">{text}</p></div>; }
