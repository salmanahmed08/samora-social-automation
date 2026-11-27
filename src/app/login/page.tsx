"use client";

import { FormEvent, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const PRODUCTION_URL = "https://samora-social-automation-sa-5c36.vercel.app";
const RESEND_COOLDOWN_SECONDS = 60;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || cooldown > 0) return;
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${PRODUCTION_URL}/auth/callback`,
        },
      });
      if (authError) throw authError;
      setMessage("Sign-in link sent. Open the newest email on this device. Older links may no longer work.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : "Unable to start sign-in.";
      if (/rate limit|too many requests|429/i.test(detail)) {
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setError("Email limit reached. Wait 60 seconds before requesting another link, then use only the newest email.");
      } else {
        setError(detail);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f4f2ed" }}>
      <form onSubmit={submit} style={{ width: "100%", maxWidth: 390, background: "#fff", padding: 32, border: "1px solid #e9e7e0", borderRadius: 14 }}>
        <div style={{ fontFamily: "Georgia,serif", letterSpacing: ".25em", fontSize: 22 }}>SAMORA</div>
        <p style={{ fontSize: 10, letterSpacing: ".15em", color: "#85877f", marginTop: 8 }}>SOCIAL COMMAND CENTER</p>
        <h1 style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 25, marginTop: 32 }}>Sign in securely</h1>
        <p style={{ fontSize: 12, color: "#777", lineHeight: 1.6 }}>Enter your authorized workspace email. We will send a one-time sign-in link to your inbox.</p>
        <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" style={{ width: "100%", padding: 13, border: "1px solid #ddd", borderRadius: 7, marginTop: 16, fontSize: 13 }} />
        <button disabled={loading || cooldown > 0} type="submit" style={{ width: "100%", padding: 13, marginTop: 12, border: 0, borderRadius: 7, background: loading || cooldown > 0 ? "#697168" : "#202821", color: "#fff", fontSize: 12, cursor: loading || cooldown > 0 ? "not-allowed" : "pointer" }}>
          {loading ? "Sending…" : cooldown > 0 ? `Try again in ${cooldown}s` : "Send sign-in link"}
        </button>
        {message && <p role="status" style={{ fontSize: 11, color: "#59634f", lineHeight: 1.6, marginTop: 14 }}>{message}</p>}
        {error && <p role="alert" style={{ fontSize: 11, color: "#a34c25", lineHeight: 1.6, marginTop: 14 }}>{error}</p>}
        <p style={{ fontSize: 10, color: "#999", lineHeight: 1.6, marginTop: 18 }}>For security, only the newest sign-in email should be used. The link opens the SAMORA production dashboard.</p>
      </form>
    </main>
  );
}
