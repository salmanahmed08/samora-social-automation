"use client";

import { FormEvent, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const RESEND_COOLDOWN_SECONDS = 60;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState<"email" | "sent">("email");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendMagicLink(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (loading || cooldown > 0) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;

    setLoading(true);
    setMessage("");
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (authError) throw authError;
      setStage("sent");
      setMessage("Sign-in link requested. Check Inbox, Spam and Promotions. The link can be used once.");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : "Unable to request a sign-in link.";
      if (/rate limit|too many requests|429/i.test(detail)) {
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setError("Email rate limit reached. Wait before requesting another link.");
      } else if (/email address not authorized/i.test(detail)) {
        setError("Supabase's default email service only sends to authorized team addresses. Configure custom SMTP for this workspace.");
      } else {
        setError(detail);
      }
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = { width: "100%", padding: 13, border: "1px solid #ddd", borderRadius: 7, marginTop: 16, fontSize: 13, boxSizing: "border-box" as const };
  const buttonStyle = { width: "100%", padding: 13, marginTop: 12, border: 0, borderRadius: 7, background: "#202821", color: "#fff", fontSize: 12, cursor: "pointer" as const };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f4f2ed" }}>
      <form onSubmit={sendMagicLink} style={{ width: "100%", maxWidth: 410, background: "#fff", padding: 32, border: "1px solid #e9e7e0", borderRadius: 14 }}>
        <div style={{ fontFamily: "Georgia,serif", letterSpacing: ".25em", fontSize: 22 }}>SAMORA</div>
        <p style={{ fontSize: 10, letterSpacing: ".15em", color: "#85877f", marginTop: 8 }}>PRIVATE BUSINESS WORKSPACE</p>
        <h1 style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 25, marginTop: 32 }}>{stage === "email" ? "Welcome back" : "Check your email"}</h1>
        <p style={{ fontSize: 12, color: "#777", lineHeight: 1.7 }}>
          {stage === "email"
            ? "Enter the authorized workspace email. We will send a secure, one-time sign-in link."
            : `A sign-in link was requested for ${email.trim().toLowerCase()}.`}
        </p>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          style={inputStyle}
          disabled={stage === "sent"}
        />
        {stage === "sent" && (
          <button type="button" onClick={() => { setStage("email"); setMessage(""); setError(""); }} style={{ background: "none", border: 0, color: "#777", fontSize: 11, marginTop: 10, cursor: "pointer" }}>
            Change email address
          </button>
        )}
        <button disabled={loading || cooldown > 0} type="submit" style={{ ...buttonStyle, opacity: loading || cooldown > 0 ? .65 : 1 }}>
          {loading ? "Please wait…" : stage === "sent" ? cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend sign-in link" : "Send secure sign-in link"}
        </button>
        {message && <p role="status" style={{ fontSize: 11, color: "#59634f", lineHeight: 1.6, marginTop: 14 }}>{message}</p>}
        {error && <p role="alert" style={{ fontSize: 11, color: "#a34c25", lineHeight: 1.6, marginTop: 14 }}>{error}</p>}
        <p style={{ fontSize: 10, color: "#999", lineHeight: 1.7, marginTop: 18 }}>
          Access is restricted to the authorized owner email. If no email arrives, the workspace administrator must configure custom SMTP and allow this site's callback URL in Supabase.
        </p>
      </form>
    </main>
  );
}
