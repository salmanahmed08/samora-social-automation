"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Bell, CheckCircle2, ChevronRight, Clock3,
  Heart, Instagram, LoaderCircle, MessageCircle, RefreshCw, ShoppingBag,
  ThumbsUp, Users, Eye, Facebook, PlugZap, ShieldCheck, AlertTriangle
} from "lucide-react";

type MetricSet = {
  views?: number; impressions?: number; reach?: number; likes?: number;
  comments?: number; shares?: number; saves?: number; clicks?: number;
};
type Conversation = {
  id: string; platform?: string; participantName?: string; participantUsername?: string;
  lastMessage?: string; updatedTime?: string; unreadCount?: number; url?: string;
};
type ActivityPost = {
  id: string; platform?: string; content?: string; commentCount?: number;
  likeCount?: number; createdTime?: string; permalink?: string;
};
type TopPost = {
  postId: string; platform?: string; publishedAt?: string;
  metrics?: MetricSet & { engagementRate?: number };
};
type DailyMetric = {
  date: string; impressions?: number; reach?: number; engagement?: number;
  views?: number; followersGained?: number;
};
type IntegrationChannel = { id: string; platform: string; username?: string; displayName?: string; status: string; canPost?: boolean; canFetchAnalytics?: boolean; tokenValid?: boolean; tokenExpiresAt?: string | null; issues?: string[]; recommendations?: string[]; };
type IntegrationItem = { id: string; label: string; status: string; detail: string; };
type IntegrationData = { integrations: IntegrationItem[]; channels: IntegrationChannel[]; checkedAt: string; summary: { connected: number; configured: number; warning: number; error: number; notConfigured: number; }; };

type DashboardData = {
  range?: { from: string; to: string };
  analytics?: { data?: Record<string, unknown> | null; error?: string | null };
  platformAnalytics?: {
    instagram?: { data?: Record<string, unknown> | null; error?: string | null };
    facebook?: { data?: Record<string, unknown> | null; error?: string | null };
  };
  inbox?: {
    instagram?: { data?: Record<string, unknown> | null; error?: string | null };
    facebook?: { data?: Record<string, unknown> | null; error?: string | null };
  };
  activity?: {
    instagram?: { data?: Record<string, unknown> | null; error?: string | null };
    facebook?: { data?: Record<string, unknown> | null; error?: string | null };
  };
  syncedAt?: string;
};

const number = (value: unknown) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
};
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? value as Record<string, unknown> : {};
const rows = <T,>(value: unknown): T[] => Array.isArray(value) ? value as T[] : [];
const metricsFrom = (value: unknown): MetricSet => {
  const source = record(value);
  const result: MetricSet = {};
  for (const key of ["views", "impressions", "reach", "likes", "comments", "shares", "saves", "clicks"] as const) {
    const metric = source[key];
    result[key] = typeof metric === "object" && metric !== null && "total" in metric
      ? number((metric as { total: unknown }).total)
      : number(metric);
  }
  return result;
};
const unwrapData = (value: unknown): Record<string, unknown> => {
  const outer = record(value);
  const nested = outer.data;
  return nested && typeof nested === "object" ? nested as Record<string, unknown> : outer;
};
const listFrom = <T,>(value: unknown): T[] => {
  const payload = record(value);
  if (Array.isArray(payload.data)) return payload.data as T[];
  const nested = record(payload.data);
  return Array.isArray(nested.data) ? nested.data as T[] : [];
};
const formatNumber = (n: number) => n.toLocaleString("en-US");
const formatWhen = (value?: string) => {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleString("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};


export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [integrationData, setIntegrationData] = useState<IntegrationData | null>(null);
  const [integrationError, setIntegrationError] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      const payload = await response.json();
      if (response.status === 401) {
        window.location.assign("/login?reason=session-expired");
        return;
      }
      if (response.status === 403) throw new Error("This email is not authorized for the SAMORA dashboard.");
      if (!response.ok) throw new Error(payload.error || "Dashboard data could not be loaded.");
      setData(payload as DashboardData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Dashboard sync failed.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    let active = true;
    const loadIntegrations = async () => {
      try {
        const response = await fetch("/api/integrations/status", { cache: "no-store" });
        if (!response.ok) throw new Error("Integration health could not be loaded.");
        const payload = await response.json() as IntegrationData;
        if (active) { setIntegrationData(payload); setIntegrationError(""); }
      } catch (cause) {
        if (active) setIntegrationError(cause instanceof Error ? cause.message : "Integration health unavailable.");
      }
    };
    void loadIntegrations();
    const timer = window.setInterval(() => void loadIntegrations(), 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const allTotals = record(record(data?.analytics?.data).totals);
  const ig = metricsFrom(record(data?.platformAnalytics?.instagram?.data).totals);
  const fb = metricsFrom(record(data?.platformAnalytics?.facebook?.data).totals);
  const conversations = useMemo(() => [
    ...listFrom<Conversation>(data?.inbox?.instagram?.data),
    ...listFrom<Conversation>(data?.inbox?.facebook?.data),
  ].sort((a, b) => new Date(b.updatedTime ?? 0).getTime() - new Date(a.updatedTime ?? 0).getTime()).slice(0, 5), [data]);
  const activity = useMemo(() => [
    ...listFrom<ActivityPost>(data?.activity?.instagram?.data),
    ...listFrom<ActivityPost>(data?.activity?.facebook?.data),
  ].sort((a, b) => new Date(b.createdTime ?? 0).getTime() - new Date(a.createdTime ?? 0).getTime()).slice(0, 5), [data]);
  const topPosts = useMemo(() => rows<TopPost>(record(data?.analytics?.data).topPosts).slice(0, 5), [data]);
  const daily = useMemo(() => rows<DailyMetric>(record(data?.analytics?.data).daily).filter(item => number(item.impressions) > 0 || number(item.views) > 0).slice(-10), [data]);
  const unread = conversations.reduce((sum, item) => sum + number(item.unreadCount), 0);
  const totalViews = number(allTotals.views);
  const totalLikes = number(allTotals.likes);
  const totalReach = number(allTotals.reach);
  const totalComments = number(allTotals.comments);
  const inboxErrors = [data?.inbox?.instagram?.error, data?.inbox?.facebook?.error].filter(Boolean);
  const analyticsError = data?.analytics?.error || data?.platformAnalytics?.instagram?.error || data?.platformAnalytics?.facebook?.error;

  return (
    <main className="dashboard">
      <header className="topbar">
        <div className="brand-lockup"><div className="brand-mark">S</div><div><div className="brand-name">SAMORA</div><div className="brand-sub">SOCIAL COMMAND</div></div></div>
        <div className="topbar-right"><span className="live-indicator"><i /> LIVE CONNECTIONS</span><span className="owner-pill">OWNER WORKSPACE</span><button className="refresh-btn" onClick={() => void load(true)} disabled={refreshing}><RefreshCw size={15} className={refreshing ? "spin" : ""}/><span>Refresh</span></button></div>
      </header>

      <section className="hero">
        <div><div className="eyebrow">YOUR SOCIAL OVERVIEW</div><h1>Good things are growing.</h1><p>Instagram and Facebook, together in one clear view.</p></div>
        <div className="hero-side"><div className="hero-date">{new Date().toLocaleDateString("en-PK", { weekday: "long", day: "numeric", month: "long" })}</div><div className="approval-chip"><CheckCircle2 size={14}/> Publishing requires your approval</div></div>
      </section>

      {error && <div className="alert"><Activity size={16}/>{error}<button onClick={() => void load(true)}>Try again</button></div>}

      <section className="section-title"><div><span className="eyebrow">AT A GLANCE</span><h2>Your numbers</h2></div><span className="period-pill">LAST 30 DAYS</span></section>
      <section className="summary-grid">
        <article className="summary-card featured"><div className="summary-top"><span>Total views</span><Eye size={17}/></div><strong>{loading ? "—" : formatNumber(totalViews)}</strong><small>Across Instagram and Facebook</small></article>
        <article className="summary-card"><div className="summary-top"><span>People reached</span><Users size={17}/></div><strong>{loading ? "—" : formatNumber(totalReach)}</strong><small>Combined account reach</small></article>
        <article className="summary-card"><div className="summary-top"><span>Likes</span><Heart size={17}/></div><strong>{loading ? "—" : formatNumber(totalLikes)}</strong><small>Post likes across both channels</small></article>
        <article className="summary-card"><div className="summary-top"><span>Unread messages</span><MessageCircle size={17}/></div><strong>{loading ? "—" : formatNumber(unread)}</strong><small>{conversations.length} recent conversations loaded</small></article>
      </section>

      <section className="section-title channel-heading"><div><span className="eyebrow">CONNECTED CHANNELS</span><h2>How each page is doing</h2></div><span className="sync-label">{refreshing ? "Updating…" : data?.syncedAt ? "Synced " + formatWhen(data.syncedAt) : "Waiting for sync"}</span></section>
      <section className="channel-grid">
        <article className="channel-card">
          <div className="channel-head"><div className="channel-brand instagram"><Instagram size={18}/></div><div><h3>Instagram</h3><p>@samorapk2008</p></div><span className="connected-tag">CONNECTED</span></div>
          <div className="channel-stats"><div><span>Views</span><strong>{loading ? "—" : formatNumber(number(ig.views ?? ig.impressions))}</strong></div><div><span>Reach</span><strong>{loading ? "—" : formatNumber(number(ig.reach))}</strong></div><div><span>Engagement</span><strong>{loading ? "—" : formatNumber(number(ig.likes) + number(ig.comments) + number(ig.shares))}</strong></div></div>
          <a className="channel-link" href="https://instagram.com/samorapk2008" target="_blank" rel="noreferrer">Open Instagram <ArrowUpRight size={14}/></a>
        </article>
        <article className="channel-card">
          <div className="channel-head"><div className="channel-brand facebook"><Facebook size={18}/></div><div><h3>Facebook</h3><p>Samora</p></div><span className="connected-tag">CONNECTED</span></div>
          <div className="channel-stats"><div><span>Views</span><strong>{loading ? "—" : formatNumber(number(fb.views ?? fb.impressions))}</strong></div><div><span>Reach</span><strong>{loading ? "—" : formatNumber(number(fb.reach))}</strong></div><div><span>Engagement</span><strong>{loading ? "—" : formatNumber(number(fb.likes) + number(fb.comments) + number(fb.shares))}</strong></div></div>
          <a className="channel-link" href="https://facebook.com/1199042363303423" target="_blank" rel="noreferrer">Open Facebook <ArrowUpRight size={14}/></a>
        </article>
      </section>
      {(analyticsError || inboxErrors.length > 0) && <p className="data-note">Some data is unavailable: {[analyticsError, ...inboxErrors].filter(Boolean).join(" · ")}</p>}

      <section className="section-title channel-heading"><div><span className="eyebrow">SYSTEM STATUS</span><h2>Integrations &amp; connection health</h2></div><span className="sync-label">{integrationData?.checkedAt ? "Checked " + formatWhen(integrationData.checkedAt) : "Checking services…"}</span></section>
      {integrationError && <p className="data-note">{integrationError}</p>}
      <section className="integration-grid">
        {integrationData?.channels.map((channel) => <article className="integration-card" key={channel.id}>
          <div className="integration-card-top"><div className="integration-icon"><ShieldCheck size={16}/></div><span className={`health-pill ${channel.status === "healthy" ? "healthy" : channel.status === "warning" ? "warning" : "error"}`}>{channel.status === "healthy" ? "HEALTHY" : channel.status.toUpperCase()}</span></div>
          <strong>{channel.platform === "instagram" ? "Instagram" : "Facebook"} account</strong><span className="integration-detail">{channel.displayName || channel.username || channel.platform}</span>
          <div className="integration-capabilities"><span>{channel.canPost ? "Posting enabled" : "Posting unavailable"}</span><span>{channel.canFetchAnalytics ? "Analytics enabled" : "Analytics unavailable"}</span></div>
          {channel.issues?.length ? <p className="integration-issue">{channel.issues.join(" · ")}</p> : null}
        </article>)}
        {integrationData?.integrations.map((item) => <article className="integration-card" key={item.id}>
          <div className="integration-card-top"><div className="integration-icon"><PlugZap size={16}/></div><span className={`health-pill ${item.status === "connected" || item.status === "configured" ? "healthy" : item.status === "warning" ? "warning" : item.status === "error" ? "error" : "pending"}`}>{item.status.replaceAll("_", " ").toUpperCase()}</span></div>
          <strong>{item.label}</strong><span className="integration-detail">{item.detail}</span>
        </article>)}
        {!integrationData && !integrationError && <article className="integration-card integration-loading"><LoaderCircle className="spin" size={18}/> Checking connected services…</article>}
      </section>

      <section className="lower-grid">
        <article className="panel">
          <div className="panel-heading"><div><span className="eyebrow">CUSTOMER CARE</span><h2>Recent messages</h2></div><span className="count-badge">{unread} unread</span></div>
          {loading ? <div className="empty-state"><LoaderCircle className="spin" size={18}/> Loading inbox…</div> : conversations.length ? conversations.map((item) => <div className="message-row" key={item.id}><div className={item.platform === "instagram" ? "mini-avatar ig" : "mini-avatar fb"}>{item.platform === "instagram" ? <Instagram size={15}/> : <Facebook size={15}/>}</div><div className="message-copy"><div className="message-name">{item.participantName || item.participantUsername || "Social customer"}<span>{formatWhen(item.updatedTime)}</span></div><p>{item.lastMessage || "New conversation"}</p></div>{number(item.unreadCount) > 0 && <b className="unread-dot">{number(item.unreadCount)}</b>}</div>) : <div className="empty-state"><MessageCircle size={19}/><div><strong>All caught up</strong><span>No new Instagram or Facebook messages found.</span></div></div>}
          <div className="panel-foot">Messages refresh automatically every minute.</div>
        </article>
        <article className="panel">
          <div className="panel-heading"><div><span className="eyebrow">COMMUNITY</span><h2>Recent activity</h2></div><span className="count-badge">{totalComments} comments</span></div>
          {loading ? <div className="empty-state"><LoaderCircle className="spin" size={18}/> Loading activity…</div> : activity.length ? activity.map((item) => <a className="activity-row" key={item.id} href={item.permalink || "#"} target="_blank" rel="noreferrer"><div className="activity-icon"><Bell size={15}/></div><div className="activity-copy"><strong>{item.platform === "instagram" ? "Instagram post" : "Facebook post"}</strong><p>{(item.content || "New post activity").slice(0, 92)}{(item.content || "").length > 92 ? "…" : ""}</p><span>{formatWhen(item.createdTime)}</span></div><div className="activity-count"><MessageCircle size={13}/>{number(item.commentCount)}<ThumbsUp size={13}/>{number(item.likeCount)}</div></a>) : <div className="empty-state"><Bell size={19}/><div><strong>No recent activity</strong><span>New comments and engagement will appear here.</span></div></div>}
          <div className="panel-foot">Recent posts and comment activity from both channels.</div>
        </article>
      </section>

      <section className="insights-grid">
        <article className="panel">
          <div className="panel-heading"><div><span className="eyebrow">CONTENT INSIGHTS</span><h2>Top-performing posts</h2></div><span className="count-badge">30 DAYS</span></div>
          {loading ? <div className="empty-state"><LoaderCircle className="spin" size={18}/> Loading top posts…</div> : topPosts.length ? topPosts.map((post) => <div className="top-post-row" key={post.postId}><div className={post.platform === "instagram" ? "mini-avatar ig" : "mini-avatar fb"}>{post.platform === "instagram" ? <Instagram size={15}/> : <Facebook size={15}/>}</div><div className="top-post-copy"><strong>{post.platform === "instagram" ? "Instagram" : "Facebook"} post</strong><span>{formatWhen(post.publishedAt)}</span></div><div className="top-post-metrics"><strong>{formatNumber(number(post.metrics?.views ?? post.metrics?.impressions))}</strong><span>views</span><strong>{formatNumber(number(post.metrics?.likes))}</strong><span>likes</span></div></div>) : <div className="empty-state"><Activity size={18}/> No post analytics available yet.</div>}
          <div className="panel-foot">Ranked by engagement using Zernio's post analytics.</div>
        </article>
        <article className="panel">
          <div className="panel-heading"><div><span className="eyebrow">PERFORMANCE TREND</span><h2>Recent daily views</h2></div><span className="count-badge">LAST 10 ACTIVE DAYS</span></div>
          {loading ? <div className="empty-state"><LoaderCircle className="spin" size={18}/> Loading trend…</div> : daily.length ? <div className="trend-list">{daily.map((item) => { const max = Math.max(...daily.map(day => number(day.views ?? day.impressions)), 1); const value = number(item.views ?? item.impressions); return <div className="trend-row" key={item.date}><span>{new Date(item.date + "T12:00:00").toLocaleDateString("en-PK", { day: "numeric", month: "short" })}</span><div className="trend-track"><i style={{ width: Math.max(2, value / max * 100) + "%" }}/></div><strong>{formatNumber(value)}</strong></div>; })}</div> : <div className="empty-state"><Activity size={18}/> Daily performance will appear when posts have analytics.</div>}
          <div className="panel-foot">Views attributed to each day, not lifetime post totals.</div>
        </article>
      </section>

      <section className="orders-strip"><div className="orders-icon"><ShoppingBag size={17}/></div><div><strong>Store orders</strong><span>Order alerts need a WooCommerce/store connection. Social inbox messages are shown above.</span></div><span className="coming-soon">STORE CONNECTION NEEDED</span></section>
      <footer className="footer"><span>SAMORA SOCIAL COMMAND CENTER</span><span>Private workspace · Approval required before publishing</span></footer>
    </main>
  );
}
