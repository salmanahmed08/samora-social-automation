"use client";
import { useEffect, useState } from "react";
import { Activity, BarChart3, CalendarDays, CheckCircle2, ChevronRight, ClipboardList, Grid2X2, Instagram, MessageCircle, Settings2, Sparkles, Users, Video, DollarSign } from "lucide-react";

const tasks = [
 { title:"Approve the weekend product reel", detail:"Instagram · Draft ready", tag:"REVIEW" },
 { title:"Prepare close-up shots for wallets", detail:"Product showcase · 4 assets needed", tag:"CONTENT" },
 { title:"Review Facebook page comments", detail:"Community · 3 conversations", tag:"INBOX" }
];
const posts = [
 { title:"Everyday carry, refined.", detail:"Instagram Reel · Product showcase", status:"Draft" },
 { title:"Details make the difference.", detail:"Facebook · Brand story", status:"Needs review" },
 { title:"Built for your daily rotation.", detail:"Instagram · Lifestyle", status:"Planned" }
];
const groups = [
 { label:"OVERVIEW", items:[{name:"Command Center",icon:Grid2X2},{name:"Analytics",icon:BarChart3},{name:"Ads Manager",icon:DollarSign},{name:"Content Calendar",icon:CalendarDays},{name:"Approval Queue",icon:CheckCircle2}] },
 { label:"ENGAGEMENT", items:[{name:"Social Inbox",icon:MessageCircle},{name:"Audience",icon:Users}] },
 { label:"WORKSPACE", items:[{name:"AI Strategist",icon:Sparkles},{name:"Media Library",icon:Video},{name:"Settings",icon:Settings2}] }
];

type AdsResponse = {
  campaigns?: { campaigns?: Array<{ name?: string; campaignName?: string; status?: string; spend?: number | string; impressions?: number | string; clicks?: number | string }> };
  adAccounts?: { accounts?: Array<{ id?: string; name?: string; currency?: string }> };
  error?: string;
};
function unwrap(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && "result" in value && typeof (value as {result?:unknown}).result === "string") {
    try { return JSON.parse((value as {result:string}).result) as Record<string, unknown>; } catch { return {}; }
  }
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

export default function Home() {
 const [active,setActive]=useState("Command Center");
 const [done,setDone]=useState<number[]>([]);
 const [notice,setNotice]=useState("");
 const [accounts,setAccounts]=useState<Array<{_id:string;platform:string;username?:string;name?:string}>>([]);
 const [accountError,setAccountError]=useState("");
 const [accountsLoading,setAccountsLoading]=useState(true);
 const [ads,setAds]=useState<AdsResponse|null>(null);
 const [adsLoading,setAdsLoading]=useState(false);
 const [adsError,setAdsError]=useState("");
 useEffect(()=>{fetch("/api/zernio/accounts").then(async r=>{if(!r.ok)throw new Error("Could not load Zernio accounts.");return r.json();}).then(data=>setAccounts(Array.isArray(data.accounts)?data.accounts:[])).catch(e=>setAccountError(e instanceof Error?e.message:"Account sync failed.")).finally(()=>setAccountsLoading(false));},[]);
 useEffect(()=>{if(active!=="Ads Manager")return;setAdsLoading(true);setAdsError("");fetch("/api/zernio/ads").then(async r=>{const data=await r.json();if(!r.ok)throw new Error(data.error||"Could not load Meta Ads.");return data as AdsResponse;}).then(data=>{const adAccounts=unwrap(data.adAccounts);const campaigns=unwrap(data.campaigns);setAds({adAccounts:adAccounts as AdsResponse["adAccounts"],campaigns:campaigns as AdsResponse["campaigns"]});}).catch(e=>setAdsError(e instanceof Error?e.message:"Meta Ads request failed.")).finally(()=>setAdsLoading(false));},[active]);
 const toggle=(i:number)=>setDone(v=>v.includes(i)?v.filter(x=>x!==i):[...v,i]);
 const campaignRows=ads?.campaigns?.campaigns ?? [];
 const adAccount=ads?.adAccounts?.accounts?.[0];
 return <div className="shell">
  <aside className="sidebar">
   <div className="brand">SAMORA<small>SOCIAL COMMAND CENTER</small></div>
   {groups.map(g=><div key={g.label}><div className="nav-label">{g.label}</div>{g.items.map(item=>{const Icon=item.icon;return <button key={item.name} className={`nav-item ${active===item.name?"active":""}`} onClick={()=>{setActive(item.name);setNotice(item.name==="Command Center"||item.name==="Ads Manager"?"":item.name+" workspace will be enabled in a later integration phase.");}}><Icon size={15}/><span>{item.name}</span></button>})}</div>)}
   <div className="sidebar-bottom">SAMORA WORKSPACE<br/><span style={{color:"#798273"}}>Social channels · linked</span></div>
  </aside>
  <main className="main">
   <header className="topbar">
    <div><div className="eyebrow">SAMORA / SOCIAL OPERATIONS</div><h1 className="page-title">{active}</h1></div>
    <div className="top-actions"><div className="date-chip">NOVEMBER 28, 2026</div><div className="user-chip">SA <span style={{marginLeft:8}}>Workspace</span></div><div className="avatar">S</div></div>
   </header>
   <section className="welcome"><div><div className="eyebrow" style={{color:"#aeb7a4"}}>YOUR DAILY BRIEFING</div><h2>Build the brand. Measure what matters.</h2><p>One focused place to plan, review and grow SAMORA across social.</p></div><div className="status">● APPROVAL MODE ON</div></section>
   {notice&&<div className="card" style={{marginTop:16,fontSize:11}}>{notice}</div>}
   {active==="Ads Manager"&&<section style={{marginTop:22}}>
    <div className="section-head"><div><h3>Meta Ads overview</h3><p>Live account and campaign data from Zernio · Facebook/Instagram Ads</p></div><span className="pill">META ADS</span></div>
    {adsLoading&&<div className="card">Loading connected Meta ad account…</div>}
    {adsError&&<div className="card" style={{color:"#9b3b32"}}>{adsError}</div>}
    {!adsLoading&&!adsError&&ads&&<div className="content-grid">
     <div className="card"><div className="panel-title">Connected ad account</div><div className="kpi-value" style={{fontSize:22}}>{adAccount?.name??"Meta Ad Account"}</div><div className="kpi-foot">{adAccount?.id??"Account ID unavailable"} · {adAccount?.currency??"PKR"}</div><div className="footer-note">Live account access confirmed through your connected Facebook profile.</div></div>
     <div className="card"><div className="panel-title">Campaigns found</div><div className="kpi-value" style={{fontSize:22}}>{campaignRows.length}</div><div className="kpi-foot">No campaigns is a valid result; it does not mean the connection failed.</div></div>
     <div className="card" style={{gridColumn:"1 / -1"}}><div className="panel-title">Campaign performance</div>{campaignRows.length===0?<div className="panel-sub">No campaigns were returned for this ad account. Create a campaign in Meta Ads Manager or refresh after one exists.</div>:campaignRows.map((campaign,i)=><div className="post-row" key={i}><div><strong>{campaign.name??campaign.campaignName??"Untitled campaign"}</strong><small>{campaign.status??"Status unavailable"} · {Number(campaign.impressions??0).toLocaleString()} impressions · {Number(campaign.clicks??0).toLocaleString()} clicks</small></div><span className="pill">{adAccount?.currency??"PKR"} {Number(campaign.spend??0).toLocaleString()}</span></div>)}</div>
    </div>}
    {!adsLoading&&!adsError&&!ads&&<div className="card">No Meta Ads data loaded yet.</div>}
   </section>}
   <div className="section-head"><div><h3>Performance snapshot</h3><p>Latest previously retrieved account insights · 30 days</p></div><span className="pill">HISTORICAL SNAPSHOT</span></div>
   <section className="kpis">
    {[
     {label:"Instagram views",value:"824",foot:"Oct 28 – Nov 27",icon:Instagram},
     {label:"Facebook media views",value:"2,476",foot:"Oct 28 – Nov 27",icon:Activity},
     {label:"Instagram interactions",value:"112",foot:"Likes, comments and shares",icon:MessageCircle},
     {label:"Published content",value:"61",foot:"30 Instagram · 31 Facebook",icon:ClipboardList}
    ].map(k=>{const Icon=k.icon;return <div className="card" key={k.label}><Icon className="kpi-icon" size={16}/><div className="kpi-label">{k.label}</div><div className="kpi-value">{k.value}</div><div className="kpi-foot">{k.foot}</div></div>})}
   </section>
   <section className="content-grid">
    <div>
     <div className="section-head"><div><h3>Channel activity</h3><p>Placeholder visualization · live trend data not connected</p></div><span className="pill">PREVIEW</span></div>
     <div className="card"><div className="panel-title">Views by channel</div><div className="panel-sub">Chart layout preview; no fabricated time series is presented as actual data</div>
      <div style={{height:150,display:"grid",placeItems:"center",background:"#f7f6f2",borderRadius:8,color:"#818579",fontSize:11,textAlign:"center",padding:20}}>Live daily breakdown will appear here after analytics API integration.</div>
      <div className="legend"><span><i className="dot"/>Facebook</span><span><i className="dot light"/>Instagram</span></div>
     </div>
     <div className="section-head"><div><h3>Content pipeline</h3><p>Sample items for interface preview — not scheduled posts</p></div><button className="outline-btn" onClick={()=>setNotice("Calendar actions will be connected after the Zernio API integration.")}>Open calendar <ChevronRight size={12}/></button></div>
     <div className="card">{posts.map((p,i)=><div className="post-row" key={p.title}><div className="post-thumb" style={{background:i===1?"linear-gradient(145deg,#343d34,#a8a38f)":undefined}}/><div><strong>{p.title}</strong><small>{p.detail}</small></div><span className="pill">{p.status}</span></div>)}</div>
    </div>
    <div>
     <div className="section-head"><div><h3>Today's priorities</h3><p>Interactive local checklist</p></div></div>
     <div className="card">{tasks.map((t,i)=><label className="task" key={t.title}><input type="checkbox" checked={done.includes(i)} onChange={()=>toggle(i)}/><span style={{textDecoration:done.includes(i)?"line-through":"none",opacity:done.includes(i)?.55:1}}>{t.title}<small>{t.detail}</small></span><span className="pill">{t.tag}</span></label>)}</div>
     <div className="section-head"><div><h3>Channel health</h3><p>Last known connected accounts</p></div></div>
     <div className="card">
      <div className="task"><Instagram size={16}/><span>Instagram<small>@samorapk2008</small></span><span className="pill">CONNECTED</span></div>
      <div className="task"><Users size={16}/><span>Facebook Page<small>Samora</small></span><span className="pill">CONNECTED</span></div>
      <div className="footer-note">{accountsLoading?"Checking account connection…":accountError?accountError:`${accounts.length} connected accounts loaded from Zernio.`}</div>
     </div>
    </div>
   </section>
   <div className="footer-note">Metrics are a historical snapshot, not a live sync. Sample content is for layout preview only. Instagram views and Facebook media views have different metric definitions.</div>
  </main>
 </div>;
}
