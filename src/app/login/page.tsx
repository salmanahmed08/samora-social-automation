"use client";

import { FormEvent, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const RESEND_COOLDOWN_SECONDS = 60;

export default function LoginPage() {
  const [email, setEmail] = useState("samorapk2008@gmail.com");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendCode() {
    if (loading || cooldown > 0) return;
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: { shouldCreateUser: false },
      });
      if (authError) throw authError;
      setStage("code");
      setMessage("If email OTP is enabled in Supabase, a 6-digit code has been sent. Check Inbox, Spam and Promotions.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : "Unable to send the verification code.";
      if (/rate limit|too many requests|429/i.test(detail)) {
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setError("Supabase email rate limit reached. Wait before requesting another code.");
      } else setError(detail);
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code.trim(),
        type: "email",
      });
      if (verifyError) throw verifyError;
      window.location.assign("/");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The code is invalid or expired. Request a new one.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (stage === "email") await sendCode();
    else await verifyCode(event);
  }

  const inputStyle = { width: "100%", padding: 13, border: "1px solid #ddd", borderRadius: 7, marginTop: 16, fontSize: 13, boxSizing: "border-box" as const };
  const buttonStyle = { width: "100%", padding: 13, marginTop: 12, border: 0, borderRadius: 7, background: "#202821", color: "#fff", fontSize: 12, cursor: "pointer" as const };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f4f2ed" }}>
      <form onSubmit={handleSubmit} style={{ width: "100%", maxWidth: 390, background: "#fff", padding: 32, border: "1px solid #e9e7e0", borderRadius: 14 }}>
        <div style={{ fontFamily: "Georgia,serif", letterSpacing: ".25em", fontSize: 22 }}>SAMORA</div>
        <p style={{ fontSize: 10, letterSpacing: ".15em", color: "#85877f", marginTop: 8 }}>SOCIAL COMMAND CENTER</p>
        <h1 style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 25, marginTop: 32 }}>{stage === "email" ? "Sign in securely" : "Enter your code"}</h1>
        <p style={{ fontSize: 12, color: "#777", lineHeight: 1.6 }}>
          {stage === "email" ? "Enter your authorized workspace email. We will send a one-time 6-digit code." : `Enter the 6-digit code sent to ${email.trim().toLowerCase()}.`}
        </p>
        {stage === "email" ? (
          <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" style={inputStyle} />
        ) : (
          <>
            <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={code} onChange={(event) => setCode(event.target.value.replace(/\\D/g, "").slice(0, 6))} placeholder="000000" style={{ ...inputStyle, letterSpacing: ".35em", fontSize: 22, textAlign: "center" }} />
            <button type="button" onClick={() => { setStage("email"); setCode(""); setError(""); setMessage(""); }} style={{ background: "none", border: 0, color: "#777", fontSize: 11, marginTop: 10, cursor: "pointer" }}>Change email</button>
          </>
        )}
        <button disabled={loading || (stage === "email" && cooldown > 0)} type="submit" style={{ ...buttonStyle, opacity: loading || (stage === "email" && cooldown > 0) ? .65 : 1 }}>
          {loading ? "Please wait…" : stage === "email" ? cooldown > 0 ? `Try again in ${cooldown}s` : "Send verification code" : "Verify and open dashboard"}
        </button>
        {stage === "code" && <button type="button" disabled={loading || cooldown > 0} onClick={() => void sendCode()} style={{ width: "100%", background: "transparent", border: 0, color: "#66715f", fontSize: 11, padding: 12, cursor: cooldown > 0 ? "not-allowed" : "pointer" }}>{cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend code"}</button>}
        {message && <p role="status" style={{ fontSize: 11, color: "#59634f", lineHeight: 1.6, marginTop: 14 }}>{message}</p>}
        {error && <p role="alert" style={{ fontSize: 11, color: "#a34c25", lineHeight: 1.6, marginTop: 14 }}>{error}</p>}
        <p style={{ fontSize: 10, color: "#999", lineHeight: 1.6, marginTop: 18 }}>Only the authorized workspace email can access this dashboard.</p>
      </form>
    </main>
  );
}
