"use client";
import { FormEvent, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email,setEmail]=useState("");
  const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setMessage("");
    try {
      const supabase=createSupabaseBrowserClient();
      const {error}=await supabase.auth.signInWithOtp({
        email,
        options:{emailRedirectTo:`${window.location.origin}/auth/callback`}
      });
      if(error) throw error;
      setMessage("Check your email for the secure sign-in link.");
    } catch(error) {
      setMessage(error instanceof Error?error.message:"Unable to start sign-in.");
    } finally { setLoading(false); }
  }
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#f4f2ed"}}>
    <form onSubmit={submit} style={{width:"100%",maxWidth:390,background:"#fff",padding:32,border:"1px solid #e9e7e0",borderRadius:14}}>
      <div style={{fontFamily:"Georgia,serif",letterSpacing:".25em",fontSize:22}}>SAMORA</div>
      <p style={{fontSize:10,letterSpacing:".15em",color:"#85877f",marginTop:8}}>SOCIAL COMMAND CENTER</p>
      <h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:25,marginTop:32}}>Sign in securely</h1>
      <p style={{fontSize:12,color:"#777",lineHeight:1.6}}>Enter your authorized workspace email. We will send you a one-time sign-in link.</p>
      <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" style={{width:"100%",padding:13,border:"1px solid #ddd",borderRadius:7,marginTop:16,fontSize:13}}/>
      <button disabled={loading} type="submit" style={{width:"100%",padding:13,marginTop:12,border:0,borderRadius:7,background:"#202821",color:"#fff",fontSize:12}}>{loading?"Sending…":"Send sign-in link"}</button>
      {message&&<p role="status" style={{fontSize:11,color:"#59634f",marginTop:14}}>{message}</p>}
    </form>
  </main>;
}
