"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isJiitEmail, ALLOWED_EMAIL_DOMAIN } from "@/lib/supabase/domain";
import toast from "react-hot-toast";
import { Mail, KeyRound, ArrowLeft, RefreshCw } from "lucide-react";

const OTP_LENGTH = 8;

function LoginContent() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [step, setStep] = useState<"email" | "otp">("email");
  const [resendCooldown, setResendCooldown] = useState(0);

  const params = useSearchParams();
  const router = useRouter();
  const denied = params.get("denied") === "1";
  const nextParam = params.get("next");
  // Memoize so the same client instance is reused across renders,
  // preventing duplicate auth listeners / reload loops.
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    async function checkExistingSession() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && isJiitEmail(user.email)) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_complete")
          .eq("id", user.id)
          .maybeSingle();

        const destination = (!profile || !profile.onboarding_complete)
          ? "/onboarding"
          : (nextParam || "/marketplace");

        // Use router.push instead of window.location.href to prevent a
        // hard navigation that re-mounts the login page and causes a reload loop.
        router.push(destination);
      }
    }
    checkExistingSession();
    // nextParam and router are stable refs; including them keeps the closure
    // fresh and satisfies exhaustive-deps without causing extra re-runs.
  }, [nextParam, router, supabase]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  async function sendOtp(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!isJiitEmail(email)) {
      toast.error(`Use your @${ALLOWED_EMAIL_DOMAIN} email address.`);
      return;
    }
    setSending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        shouldCreateUser: true,
        // The email template must use {{ .Token }}, rather than
        // {{ .ConfirmationURL }}, so Supabase sends a code, not a magic link.
      },
    });
    setSending(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setStep("otp");
    setResendCooldown(30);
    toast.success("OTP sent to your email!");
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleanOtp = otp.replace(/\D/g, "");
    if (cleanOtp.length !== OTP_LENGTH) {
      toast.error(`Enter the ${OTP_LENGTH}-digit verification code.`);
      return;
    }

    setVerifying(true);
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: cleanOtp,
      type: "email",
    });

    if (error || !data.user) {
      setVerifying(false);
      toast.error(error?.message ?? "Invalid or expired OTP. Please try again.");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("onboarding_complete")
      .eq("id", data.user.id)
      .maybeSingle();

    setVerifying(false);
    const destination = profileError || !profile || !profile.onboarding_complete
      ? "/onboarding"
      : (nextParam || "/marketplace");

    // The onboarding form confirms the browser session again before allowing
    // any profile data to be saved.
    window.location.assign(destination);
  }

  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <main className="min-h-screen bg-navy-950 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-display text-2xl font-bold text-paper">UniTrade</h1>
          <p className="text-gold-400 text-xs font-mono mt-1">For JIIT Noida</p>
        </div>

        <div className="bg-paper rounded-card shadow-card p-6">
          {denied && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2.5">
              Please sign in using your verified JIIT student email.
            </div>
          )}

          {step === "email" ? (
            <form onSubmit={sendOtp} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-navy-900">JIIT student email</label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-700/40" />
                  <input
                    type="email"
                    required
                    autoFocus
                    placeholder={`your-id@${ALLOWED_EMAIL_DOMAIN}`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
              </div>
              <button type="submit" disabled={sending} className="btn-accent w-full">
                {sending ? "Sending code…" : "Send 8-digit code"}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              <div className="rounded-xl bg-mist/40 border border-mist/80 p-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-medium text-navy-900 break-all select-all">
                  {email}
                </span>
                <button
                  type="button"
                  onClick={() => setStep("email")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:text-navy-950 shrink-0"
                >
                  <ArrowLeft className="h-3 w-3" /> Change
                </button>
              </div>

              <div>
                <label className="text-sm font-medium text-navy-900">Enter 8-digit verification code</label>
                <div className="relative mt-1.5">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-700/40" />
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={OTP_LENGTH}
                    required
                    autoFocus
                    placeholder="00000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
                    className="input-field pl-10 tracking-[0.25em] font-mono text-lg text-center font-semibold"
                  />
                </div>
                <p className="text-xs text-navy-700/50 mt-1.5">
                  Check your JIIT inbox for the 8-digit code.
                </p>
              </div>

              <button type="submit" disabled={verifying} className="btn-accent w-full">
                {verifying ? "Verifying…" : "Verify & Sign In"}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  disabled={resendCooldown > 0 || sending}
                  onClick={() => sendOtp()}
                  className="text-xs text-navy-800 hover:text-gold-600 font-medium disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <RefreshCw className={`h-3 w-3 ${sending ? "animate-spin" : ""}`} />
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend 8-digit code"}
                </button>
              </div>
            </form>
          )}

          <div className="flex items-center gap-3 my-5">
            <div className="h-px bg-mist flex-1" />
            <span className="text-xs text-navy-700/40">or</span>
            <div className="h-px bg-mist flex-1" />
          </div>

          <button onClick={signInWithGoogle} className="btn-ghost w-full">
            Continue with Google
          </button>
          <p className="text-xs text-navy-700/40 text-center mt-3">
            Only @{ALLOWED_EMAIL_DOMAIN} accounts can access UniTrade — domain verified
            automatically on login.
          </p>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-navy-950" />}>
      <LoginContent />
    </Suspense>
  );
}
