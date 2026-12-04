"use client";
import type {FormEvent,ReactNode} from "react";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import AdminNotifications from "@/components/AdminNotifications";
import AdminAppUpdate from "@/components/AdminAppUpdate";
import AdminMobileAccess from "@/components/AdminMobileAccess";
import AdminSecurity from "@/components/AdminSecurity";import AdminAuthMethods from "@/components/AdminAuthMethods";
import AdminFaceId from "@/components/AdminFaceId";
import AdminRecaptcha from "@/components/AdminRecaptcha";
import AdminGuestAccess from "@/components/AdminGuestAccess";
import AdminSupport from "@/components/AdminSupport";
import AdminHelpChat from "@/components/AdminHelpChat";
import AdminSupportTeam from "@/components/AdminSupportTeam";
import AdminServiceCatalog from "@/components/AdminServiceCatalog";
import AdminTrafficAnalytics from "@/components/AdminTrafficAnalytics";
import AdminVouchers from "@/components/AdminVouchers";
import AdminMerchants from "@/components/AdminMerchants";
import AdminSystemMaintenance from "@/components/AdminSystemMaintenance";
import AdminUserLookup from "@/components/AdminUserLookup";

type Pack={coins:number;priceUsd:number;popular?:boolean};
type Stats={users:number;verifiedUsers?:number;todayUsers?:number;monthlyUsers?:number;activeNumbers:number;todayOrders:number;revenueCoins:number;walletCoins?:number;orderStatuses?:{status:string;count:number}[];topServices?:{service:string;count:number;coins:number}[];analytics?:{pageViews:number;clicks:number;uniqueVisitors:number};settings:{markupPercent:number;coinsPerUsd:number;minTopupUsd:number;maxTopupUsd:number;coinPackages:Pack[];providerOperator:string;providerOperators:string[];smsProvider:"5sim"|"tiger";provider5simEnabled?:boolean;providerTigerEnabled?:boolean};providers:{name:string;status:string;balance?:any;balanceError?:string}[]};
type User={id:string;publicId?:string;email:string|null;phone?:string|null;name:string|null;role:string;coins:number;verified_at?:string|null;badge_verified_at?:string|null;badge_verified_by?:string|null;created_at?:string;suspended_at?:string|null;suspension_reason?:string};
type Order={id:string;user_id:string;name:string;email:string;provider_order_id:string;service:string;service_display?:string;country:string;country_code:string;phone_number:string;provider_cost_usd:number;price_coins:number;status:string;code:string;full_sms:string;created_at:string;expires_at:string;cancelled_at?:string;completed_at?:string;refund_coins:number};

export default function AdminPanel(){
 const[stats,setStats]=useState<Stats|null>(null),[tab,setTab]=useState("overview"),[users,setUsers]=useState<User[]>([]),[orders,setOrders]=useState<Order[]>([]),[error,setError]=useState(""),[saved,setSaved]=useState(""),[refreshing,setRefreshing]=useState(false);
 async function loadStats(){const r=await fetch("/api/admin/stats",{cache:"no-store"});const d=await r.json();d.ok?setStats(d):setError(d.error||"Unable to load admin data")}
 async function loadData(t=tab){if(t==="users"){const r=await fetch("/api/admin/users",{cache:"no-store"});const d=await r.json();if(d.ok)setUsers(d.users||[]);else setError(d.error||"Unable to load users")}if(t==="orders"||t==="active otp"){const r=await fetch("/api/admin/orders",{cache:"no-store"});const d=await r.json();if(d.ok)setOrders(d.orders||[]);else setError(d.error||"Unable to load orders")}}
 async function refresh(){setRefreshing(true);setError("");await Promise.all([loadStats(),loadData(tab)]);setRefreshing(false)}
 useEffect(()=>{loadStats()},[]);
 useEffect(()=>{loadData(tab)},[tab]);

 async function saveSettings(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(!stats)return;
   const f=new FormData(e.currentTarget);
   let coinPackages=stats.settings.coinPackages;try{const raw=String(f.get("coinPackagesJson")||"");if(raw)coinPackages=JSON.parse(raw)}catch{setError("Wallet packages are invalid. Check the amount and USD price.");return}const body={markupPercent:Number(f.get("markupPercent")),coinsPerUsd:stats.settings.coinsPerUsd,coinPackages,minTopupUsd:Number(f.get("minTopupUsd")),maxTopupUsd:Number(f.get("maxTopupUsd")),paymentExpiryMinutes:Number(f.get("paymentExpiryMinutes")),providerOperator:String(f.get("providerOperator")||"any"),smsProvider:String(f.get("smsProvider")||"5sim"),providerOperators:String(f.get("providerOperators")||"any").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean)};
   const r=await fetch("/api/admin/stats",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),d=await r.json();
   if(d.ok){setStats({...stats,settings:d.settings});setSaved("Pricing saved.");setTimeout(()=>setSaved(""),2500)}else setError(d.error||"Unable to save")
 }

 async function deleteUser(user:User){
   if(user.role==="admin"){setError("Administrator accounts cannot be deleted here.");return}
   if(!confirm("Delete "+(user.email||user.name||"this user")+"? Their login sessions, API key and notification devices will be removed. This cannot be undone."))return;
   setError("");
   try{
    const response=await fetch("/api/admin/users",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:user.id})});
    const data=await response.json();
    if(!response.ok||!data.ok){setError(data.error||"Unable to delete user.");return}
    setUsers(rows=>rows.filter(row=>row.id!==user.id));
    setSaved("User deleted. Their email can register again.");
    window.setTimeout(()=>setSaved(""),3000);
    await loadStats();
   }catch{setError("Unable to delete user. Please try again.")}
 }

 async function setUserSuspension(user:User,action:"suspend"|"unsuspend"){
   let reason="";
   if(action==="suspend"){const answer=prompt("Explain why "+(user.email||"this account")+" is being suspended. The user will receive this reason by email.");if(answer===null)return;reason=answer.trim();if(!reason){setError("A suspension reason is required.");return}}
   if(!confirm(action==="suspend"?"Suspend "+user.email+" and end active sessions?":"Restore "+user.email+" and send a confirmation email?"))return;
   setError("");try{const r=await fetch("/api/admin/users",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:user.id,action,reason})});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to update account status.");setUsers(rows=>rows.map(row=>row.id===user.id?{...row,suspended_at:action==="suspend"?new Date().toISOString():null,suspension_reason:action==="suspend"?reason:""}:row));setSaved(action==="suspend"?"Account suspended and sessions revoked.":"Account restored; confirmation email attempted.");window.setTimeout(()=>setSaved(""),3500)}catch(e){setError(e instanceof Error?e.message:"Unable to update account status.")}
 }

 async function verifyUser(user:User){
  if(user.verified_at)return;
  if(!confirm("Verify the email address "+(user.email||"for this account")+" without sending an OTP?"))return;
  setError("");
  try{const r=await fetch("/api/admin/users",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:user.id,action:"verify"})});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to verify this account.");setUsers(rows=>rows.map(row=>row.id===user.id?{...row,verified_at:d.verifiedAt||new Date().toISOString()}:row));setSaved("Email verified by admin. The user can continue without entering an OTP.");window.setTimeout(()=>setSaved(""),3500);}
  catch(e){setError(e instanceof Error?e.message:"Unable to verify this account.")}
 }
 async function setUserBadge(user:User,verified:boolean){
  if(!confirm((verified?"Grant the official Numelixa verified badge to ":"Remove the official Numelixa verified badge from ")+(user.name||user.email||"this account")+"?"))return;
  setError("");
  try{
   const r=await fetch("/api/admin/users/verification",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:user.id,verified})});
   const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to update verified badge.");
   setUsers(rows=>rows.map(row=>row.id===user.id?{...row,badge_verified_at:d.badgeVerifiedAt||null,badge_verified_by:d.badgeVerifiedBy||null}:row));
   setSaved(verified?"Official verified badge granted.":"Official verified badge removed.");
   window.setTimeout(()=>setSaved(""),3000);
  }catch(e){setError(e instanceof Error?e.message:"Unable to update verified badge.")}
 }
 async function changeUserPassword(user:User){
  const password=prompt("Set a new password for "+(user.email||user.name||"this user")+" (at least 8 characters):");
  if(password===null)return;
  if(password.length<8||password.length>128){setError("Password must be 8–128 characters.");return;}
  if(!confirm("Change this user's password and sign out all existing sessions?"))return;
  setError("");
  try{const r=await fetch("/api/admin/users/password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:user.id,password})});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to change password.");setSaved("Password changed. All existing sessions for this user have been signed out.");window.setTimeout(()=>setSaved(""),3500);}
  catch(e){setError(e instanceof Error?e.message:"Unable to change password.")}
 }
 async function adjustCoins(user:User,mode:"add"|"remove"|"set"){
   const raw=prompt(mode==="set"?"Set exact USD wallet balance:":"USD amount to "+mode+":");
   if(raw===null)return;
   const amountUsd=Number(raw);
   if(!Number.isFinite(amountUsd)||amountUsd<0||Math.abs(Math.round(amountUsd*100)/100-amountUsd)>0.000001){setError("Enter a valid USD amount with up to two decimal places.");return}
   const r=await fetch("/api/admin/users/coins",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:user.id,mode,amountUsd})});
   const d=await r.json();if(!d.ok){setError(d.error||"Wallet balance update failed");return}
   setUsers(v=>v.map(x=>x.id===user.id?{...x,coins:d.coins}:x));setSaved("Wallet balance updated to $"+Number(d.balanceUsd||0).toFixed(2)+" USD.");window.setTimeout(()=>setSaved(""),2500);
 }

 async function cancelWaitingOrder(order:Order){
  if(String(order.status).toLowerCase()!=="waiting")return;
  if(!confirm("Cancel this waiting "+(order.service_display||order.service)+" order? The provider must confirm cancellation before the order is marked cancelled and the USD balance is refunded."))return;
  setError("");setSaved("");
  try{
   const r=await fetch("/api/admin/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId:order.id})});
   const d=await r.json();
   if(!r.ok||!d.ok)throw new Error(d.error||"Unable to cancel waiting order.");
   setSaved(d.message||"Waiting order cancelled.");
   await loadData("orders");await loadStats();
  }catch(e){setError(e instanceof Error?e.message:"Unable to cancel waiting order.")}
 }

 const topUsers=useMemo(()=>[...users].sort((a,b)=>b.coins-a.coins),[users]);
 const waiting=useMemo(()=>orders.filter(o=>String(o.status).toLowerCase()==="waiting"),[orders]);

 return <div className="admin-shell">
  <header className="admin-header"><div><span className="eyebrow">NUMELIXA ADMIN</span><h1>Control center</h1><small className="admin-live">Live management dashboard</small></div><div className="admin-head-actions"><Link href="/admin/email" className="primary-btn">✉ Email center</Link><button className="secondary-btn" onClick={refresh}>{refreshing?"Refreshing…":"↻ Refresh"}</button><Link href="/" className="secondary-btn">Open app</Link></div></header>
  {error&&<div className="error-box">{error}<button onClick={()=>setError("")}>×</button></div>}{saved&&<div className="success-box">{saved}</div>}
  <div className="admin-tabs">{["overview","statistics","global view","traffic sources","users","user lookup","active otp","orders","pricing","providers","service & country manager","payments","mastercard control","local payments","ebirr","notifications","authentication","face id","guest access","app updates","maintenance","app control","app countries","app devices","security","Cloudflare Turnstile","support","referrals","vouchers","merchants"].map(x=><button key={x} className={tab===x?"tab active":"tab"} onClick={()=>setTab(x)}>{x==="payments"?"Payment orders":x==="mastercard control"?"💳 Mastercard Control":x==="app updates"?"📱 App Updates":x}</button>)}</div>
  {tab==="overview"&&<Overview stats={stats} waiting={waiting.length}/>}
  {tab==="statistics"&&<Statistics stats={stats} waiting={waiting.length}/>}
  {tab==="global view"&&<AdminTrafficAnalytics/>}
  {tab==="user lookup"&&<AdminUserLookup/>}
  {tab==="merchants"&&<AdminMerchants/>}
  {tab==="referrals"&&<div className="admin-card"><h2>Referral program</h2><p>Manage referral commissions, paying conversions and withdrawal approvals.</p><Link href="/admin/referrals" className="primary-btn">Open referral controls →</Link></div>}
  {tab==="traffic sources"&&<AdminTrafficAnalytics/>}
  {tab==="users"&&<UsersTable users={topUsers} coinsPerUsd={stats?.settings.coinsPerUsd} onAdjust={adjustCoins} onDelete={deleteUser} onSuspension={setUserSuspension} onVerify={verifyUser} onBadge={setUserBadge} onPassword={changeUserPassword}/>}
  {tab==="active otp"&&<OrdersTable orders={waiting} coinsPerUsd={stats?.settings.coinsPerUsd} title={"OTP currently waiting ("+waiting.length+")"} active onCancel={cancelWaitingOrder}/>}
  {tab==="orders"&&<OrdersTable orders={orders} coinsPerUsd={stats?.settings.coinsPerUsd} title={"All orders ("+orders.length+")"} onCancel={cancelWaitingOrder}/>}
  {tab==="providers"&&<Providers stats={stats}/>}
    {tab==="service & country manager"&&<AdminServiceCatalog/>}
  {tab==="vouchers"&&<AdminVouchers/>}
  {tab==="payments"&&<AdminPayments/>}
  {tab==="mastercard control"&&<AdminMastercardControl/>}
  {tab==="local payments"&&<Table title="Local Payments"><p className="admin-help">Open or close Local Payment independently from Crypto Payment. When closed, customers only see Crypto Payment.</p><a href="/admin/local-payments" className="primary-btn" style={{display:"inline-flex",textDecoration:"none",alignItems:"center",justifyContent:"center"}}>Manage Local Payments →</a></Table>}
  {tab==="ebirr"&&<Table title="eBirr Ethiopia"><p className="admin-help">Control eBirr checkout availability, the ETB per USD rate, the receiving number, SMS device pairing and customer payment verification.</p><a href="/admin/ebirr" className="primary-btn" style={{display:"inline-flex",textDecoration:"none",alignItems:"center",justifyContent:"center"}}>Open eBirr controls →</a></Table>}
  {tab==="pricing"&&stats&&<PricingForm stats={stats} onSave={saveSettings}/>}
  {tab==="notifications"&&<AdminNotifications/>}
  {tab==="authentication"&&<AdminAuthMethods/>}
  {tab==="face id"&&<AdminFaceId/>}
  {tab==="guest access"&&<AdminGuestAccess/>}
  {tab==="app updates"&&<AdminAppUpdate/>}
  {tab==="maintenance"&&<AdminSystemMaintenance/>}
  {tab==="app control"&&<AdminMobileAccess/>}
  {tab==="app countries"&&<AdminMobileAccess section="countries"/>}
  {tab==="app devices"&&<AdminMobileAccess section="devices"/>}
  {tab==="security"&&<AdminSecurity/>}
  {tab==="Cloudflare Turnstile"&&<AdminRecaptcha/>}
  {tab==="support"&&<><AdminHelpChat/><AdminSupportTeam/><AdminSupport/></>}
 </div>
}

function PricingForm({stats,onSave}:{stats:Stats;onSave:(e:FormEvent<HTMLFormElement>)=>void}){
 const [operators,setOperators]=useState<string[]>(Array.from(new Set([...(stats.settings.providerOperators||[]),"any"])).map(x=>String(x).toLowerCase()));
 const [newOperator,setNewOperator]=useState("");
 const [packages,setPackages]=useState<Pack[]>(stats.settings.coinPackages||[]);
 function addOperator(){const v=newOperator.trim().toLowerCase();if(!v||operators.includes(v))return;setOperators([...operators,v]);setNewOperator("")}
 function removeOperator(v:string){if(v==="any")return;setOperators(operators.filter(x=>x!==v))}
 function updatePackage(index:number,field:"coins"|"priceUsd",value:number){setPackages(items=>items.map((p,i)=>i===index?{...p,[field]:value}:p))}
 function addPackage(){if(packages.length>=6)return;setPackages(items=>[...items,{coins:Math.max(0,...items.map(p=>Number(p.coins)||0))+1,priceUsd:1,popular:items.length===0}])}
 function removePackage(index:number){setPackages(items=>items.filter((_,i)=>i!==index).map((p,i)=>({...p,popular:i===0?true:p.popular})))}
 function markPopular(index:number){setPackages(items=>items.map((p,i)=>({...p,popular:i===index})))}
 return <Table title="Numelixa pricing & SMS providers">
  <form onSubmit={onSave} className="admin-form">
   <label>Active SMS purchase provider<select name="smsProvider" defaultValue={stats.settings.smsProvider||"5sim"}><option value="5sim">5SIM — New Protocol</option><option value="tiger">Tiger SMS</option></select><small>Switching affects new purchases, prices, countries and services. Existing activations stay pinned to the provider they were purchased from.</small></label>
   <label>Provider markup %<input name="markupPercent" type="number" min="0" step="0.1" defaultValue={stats.settings.markupPercent}/><small>This percentage is added to the active provider cost before the final USD price is calculated.</small></label>
   <label>5SIM purchase operator<select name="providerOperator" defaultValue={stats.settings.providerOperator||"any"}>{operators.map(x=><option key={x} value={x}>{x==="any"?"Any operator":x}</option>)}</select><small>Any uses the provider's default operator. Named operators apply only where supported.</small></label>
   <div className="coin-package-admin"><div className="coin-package-admin-head"><div><b>5SIM operators</b><small>Add or remove operator names. “any” cannot be removed.</small></div></div><div className="coin-package-row"><input value={newOperator} onChange={e=>setNewOperator(e.target.value)} placeholder="e.g. tele2, mts, beeline"/><button type="button" className="secondary-btn" onClick={addOperator}>+ Add</button></div><input type="hidden" name="providerOperators" value={operators.join(",")}/><div className="admin-tags">{operators.map(x=><span className="admin-tag" key={x}>{x}<button type="button" onClick={()=>removeOperator(x)} disabled={x==="any"}>×</button></span>)}</div></div>
   <div className="coin-package-admin">
    <div className="coin-package-admin-head"><div><b>Wallet top-up options</b><small>Use exactly 4 or 6 clear options. Change prices or add/remove packages here.</small></div><button type="button" className="secondary-btn" onClick={addPackage} disabled={packages.length>=6}>+ Add option</button></div>
    {packages.length!==4&&packages.length!==6&&<small className="wallet-package-count-warning">Choose 4 or 6 options before saving. Add one option or remove one more.</small>}
    <input type="hidden" name="coinPackagesJson" value={JSON.stringify(packages)}/>
    {packages.map((p,index)=><div className="coin-package-row" key={index}>
      <label className="nx-package-field">Wallet units<input type="number" min="1" step="1" value={p.coins} onChange={e=>updatePackage(index,"coins",Number(e.target.value))}/></label>
      <label className="nx-package-field">Price (USD)<input type="number" min="0.01" step="0.01" value={p.priceUsd} onChange={e=>updatePackage(index,"priceUsd",Number(e.target.value))}/></label>
      <button type="button" className="secondary-btn" onClick={()=>markPopular(index)}>{p.popular?"★ Popular":"Set popular"}</button>
      <button type="button" className="secondary-btn" onClick={()=>removePackage(index)} disabled={packages.length<=1}>Remove</button>
    </div>)}
   </div>
   <label>Minimum custom top-up USD<input name="minTopupUsd" type="number" min="0.01" step="0.01" defaultValue={stats.settings.minTopupUsd}/></label>
   <label>Maximum custom top-up USD<input name="maxTopupUsd" type="number" min="0.01" step="0.01" defaultValue={stats.settings.maxTopupUsd}/></label>
   <label>Crypto payment checkout timer (minutes)<input name="paymentExpiryMinutes" type="number" min="1" max="1440" step="1" defaultValue={(stats.settings as any).paymentExpiryMinutes??15}/><small>Choose 1–1440 minutes. When a user cancels or leaves checkout, the amount reservation is released immediately; this timer controls only the visible checkout window.</small></label>
   <button className="primary-btn" type="submit" disabled={packages.length!==4&&packages.length!==6}>Save pricing & wallet options</button>
  </form>
 </Table>
}

function Statistics({stats,waiting}:{stats:Stats|null;waiting:number}){
 const money=(coins:number)=>"$"+(Number(coins||0)/(Number(stats?.settings.coinsPerUsd)||100)).toFixed(2);
 const metrics=[
  ["All registered users",stats?.users??"—"],
  ["New users today",stats?.todayUsers??"—"],
  ["New users this month",stats?.monthlyUsers??"—"],
  ["Verified accounts",stats?.verifiedUsers??"—"],
  ["Active number orders",stats?.activeNumbers??"—"],
  ["Orders started today",stats?.todayOrders??"—"],
  ["Pending OTP orders",waiting],
  ["Wallet funds in circulation",stats?money(stats.walletCoins||0):"—"],
  ["Total credited volume",stats?money(stats.revenueCoins||0):"—"],
  ["Website page views",stats?.analytics?.pageViews??"—"],
  ["Website clicks",stats?.analytics?.clicks??"—"],
  ["Unique visitor sessions",stats?.analytics?.uniqueVisitors??"—"]
 ];
 return <section style={{display:"grid",gap:16}}>
  <div className="admin-card"><span className="eyebrow">PLATFORM PERFORMANCE</span><h2>Statistics</h2><p className="admin-help">Live totals from the Numelixa database. Today and monthly user counts use the server's calendar date; visitor totals are anonymous analytics sessions.</p><div className="admin-grid admin-grid-wide">{metrics.map(([label,value])=><div className="metric" key={String(label)}><span>{label}</span><strong>{typeof value==="number"?value.toLocaleString():value}</strong><small>live database</small></div>)}</div></div>
  <div className="admin-two-col">
   <Table title="Order status breakdown"><div className="admin-stat-list">{(stats?.orderStatuses||[]).length?(stats?.orderStatuses||[]).map(x=><div className="admin-row" key={x.status}><span><b>{x.status}</b><small>orders</small></span><strong>{x.count.toLocaleString()}</strong></div>):<div className="country-loading">No order data yet.</div>}</div></Table>
   <Table title="Most requested services"><div className="admin-stat-list">{(stats?.topServices||[]).length?(stats?.topServices||[]).map(x=><div className="admin-row" key={x.service}><span><b>{x.service}</b><small>{money(x.coins)} credited</small></span><strong>{x.count.toLocaleString()}</strong></div>):<div className="country-loading">No service data yet.</div>}</div></Table>
  </div>
 </section>;
}
function Overview({stats,waiting}:{stats:Stats|null;waiting:number}){
 const statuses=stats?.orderStatuses||[];
 const services=stats?.topServices||[];
 return <>
  <div className="admin-grid admin-grid-wide">{[["Total users",stats?.users??"—"],["Today users",stats?.todayUsers??"—"],["Monthly users",stats?.monthlyUsers??"—"],["Verified",stats?.verifiedUsers??"—"],["Waiting OTP",waiting],["Orders today",stats?.todayOrders??"—"],["Wallet balance (USD)",stats?"$"+(Number(stats.walletCoins||0)/(Number(stats.settings.coinsPerUsd)||100)).toFixed(2):"—"],["Credit volume (USD)",stats?"$"+(Number(stats.revenueCoins||0)/(Number(stats.settings.coinsPerUsd)||100)).toFixed(2):"—"],["Total clicks",stats?.analytics?.clicks??"—"],["Unique sessions",stats?.analytics?.uniqueVisitors??"—"],["Page views",stats?.analytics?.pageViews??"—"]].map(([a,b])=><div className="metric" key={a}><span>{a}</span><strong>{b}</strong><small>live database</small></div>)}</div>
  <p className="admin-help">Traffic analytics started with this release; earlier visits are not included. Visitor counts are anonymous session totals.</p>
  <div className="admin-two-col">
   <Table title="Order status"><div className="admin-stat-list">{statuses.length?statuses.map(x=><div className="admin-row" key={x.status}><span><b>{x.status}</b><small>orders</small></span><strong>{x.count.toLocaleString()}</strong></div>):<div className="country-loading">No order data yet.</div>}</div></Table>
   <Table title="Top services"><div className="admin-stat-list">{services.length?services.map(x=><div className="admin-row" key={x.service}><span><b>{x.service}</b><small>${(Number(x.coins||0)/(Number(stats?.settings.coinsPerUsd)||100)).toFixed(2)} USD</small></span><strong>{x.count.toLocaleString()}</strong></div>):<div className="country-loading">No service data yet.</div>}</div></Table>
  </div>
  <Table title="System health"><div className="check">✓ MongoDB storage connected</div><div className="check">✓ 5SIM live catalog and order integration</div><div className="check">✓ Cryptomus wallet payment integration</div><div className="check">✓ Spacemail transactional email integration</div></Table>
  <Table title="Admin control"><div className="admin-cap-grid"><div>Users & balances<small>Search users and adjust USD wallet balances.</small></div><div>Orders & OTP<small>Inspect phone, SMS, provider order, status and expiry.</small></div><div>Pricing & operators<small>Control USD pricing, top-up limits and 5SIM operators.</small></div><div>Live monitoring<small>Track users, USD wallet value, order status and service demand.</small></div></div></Table>
 </>
}
function UsersTable({users,coinsPerUsd=100,onAdjust,onDelete,onSuspension,onVerify,onBadge,onPassword}:{users:User[];coinsPerUsd?:number;onAdjust:(u:User,m:"add"|"remove"|"set")=>void;onDelete:(u:User)=>void;onSuspension:(u:User,a:"suspend"|"unsuspend")=>void;onVerify:(u:User)=>void;onBadge:(u:User,verified:boolean)=>void;onPassword:(u:User)=>void}){
 const[q,setQ]=useState("");
 const list=users.filter(u=>(String(u.name||"")+" "+String(u.email||"")+" "+String(u.phone||"")+" "+String(u.id||"")+" "+String(u.publicId||"")).toLowerCase().includes(q.toLowerCase()));
 return <Table title={"Users, status & contact ("+list.length+")"}>
  <div className="admin-search"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search name, email, phone or Numelixa ID…"/></div>
  {list.map(u=><div className="admin-user-row" key={u.id}>
   <div><b>{u.name||"Numelixa user"}</b><small className="admin-public-id">Numelixa ID: <b>{u.publicId||"Assigned when user next signs in"}</b></small><small>Internal account reference: {u.id}</small>{u.email&&<small>{u.email}</small>}{u.phone&&<small>Phone: {u.phone}</small>}
    <span className={"admin-email-verification "+(u.verified_at?"is-verified":"is-unverified")}>{u.verified_at?"✓ Email verified":"! Email not verified"}</span><span className={"admin-email-verification "+(u.badge_verified_at?"is-verified":"is-unverified")}>{u.badge_verified_at?"✦ Official badge active":"No public verification badge"}</span>
    <span className={"admin-email-verification "+(u.suspended_at?"is-unverified":"is-verified")}>{u.suspended_at?"Suspended":"Account active"}</span>{u.suspended_at&&<small>Reason: {u.suspension_reason||"Not specified"}</small>}
    <strong>$​{(Number(u.coins||0)/(Number(coinsPerUsd)||100)).toFixed(2)} USD</strong>
   </div>
   <div className="coin-actions">
    <Link href={"/admin/users/"+encodeURIComponent(u.id)} className="secondary-btn">History / ID</Link>
    <button onClick={()=>onAdjust(u,"add")}>+ Add USD</button><button onClick={()=>onAdjust(u,"remove")}>− Remove</button><button onClick={()=>onAdjust(u,"set")}>Set balance</button>
    {u.role!=="admin"&&!u.verified_at&&<button className="nx-admin-verify-user" onClick={()=>onVerify(u)}>✓ Verify email</button>}{u.role!=="admin"&&<button className="nx-admin-verify-user" onClick={()=>onBadge(u,!u.badge_verified_at)}>{u.badge_verified_at?"Remove verified badge":"Grant verified badge"}</button>}
    {u.role!=="admin"&&<button className="nx-admin-password-user" onClick={()=>onPassword(u)}>Change password</button>}
    {u.role!=="admin"&&<button onClick={()=>onSuspension(u,u.suspended_at?"unsuspend":"suspend")}>{u.suspended_at?"Unsuspend":"Suspend"}</button>}
    {u.role!=="admin"&&<button className="admin-delete-user" onClick={()=>onDelete(u)}>Delete</button>}
   </div>
  </div>)}
 </Table>
}

function OrdersTable({orders,title,active=false,coinsPerUsd=100,onCancel}:{orders:Order[];title:string;active?:boolean;coinsPerUsd?:number;onCancel:(order:Order)=>void}){return <Table title={title}>{!orders.length&&<div className="country-loading">No orders found.</div>}{orders.map(o=><div className="admin-order-card" key={o.id}><div className="admin-order-head"><b>{o.service_display||o.service} · {o.country}</b><span className={"status "+(active?"active":"")}>{o.status}</span></div><div className="admin-order-meta"><span>User: {o.name||o.email}</span><span>Phone: {o.phone_number||"Waiting for number"}</span><span>Price: ${(Number(o.price_coins||0)/(Number(coinsPerUsd)||100)).toFixed(2)} USD</span><span>Expires: {o.expires_at?new Date(o.expires_at).toLocaleString():"—"}</span></div>{(o.code||o.full_sms)&&<div className="admin-sms-box"><b>OTP / SMS</b><strong>{o.code||"No parsed code"}</strong><small>{o.full_sms||"No full SMS text"}</small></div>}<div className="admin-order-meta"><span>Provider order: {o.provider_order_id||"—"}</span><span>Created: {o.created_at?new Date(o.created_at).toLocaleString():"—"}</span></div>{String(o.status).toLowerCase()==="waiting"&&<div style={{display:"flex",justifyContent:"flex-end",marginTop:12}}><button className="secondary-btn" onClick={()=>onCancel(o)}>Cancel waiting order</button></div>}</div>)}</Table>}

function Table({title,children}:{title:string;children:ReactNode}){return <div className="admin-card"><h2>{title}</h2>{children}</div>}
function Providers({stats}:{stats:Stats|null}){
 const [busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 if(!stats)return <Table title="SMS network control"><div className="country-loading">Loading provider control…</div></Table>;
 const s=stats.settings;
 async function apply(provider:"5sim"|"tiger",enabled:boolean){
  const five=provider==="5sim"?enabled:s.provider5simEnabled!==false;
  const tiger=provider==="tiger"?enabled:s.providerTigerEnabled!==false;
  if(!five&&!tiger){setMsg("At least one SMS provider must remain enabled.");return}
  setBusy(true);setMsg("");
  try{
   const r=await fetch("/api/admin/stats",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({providerControl:true,smsProvider:smsProviderFor(provider,enabled,five,tiger),provider5simEnabled:five,providerTigerEnabled:tiger})});
   const d=await r.json();
   if(!d.ok){setMsg(d.error||"Unable to update provider.");return}
   window.location.reload();
  }catch{setMsg("Unable to update provider control.")}
  finally{setBusy(false)}
 }
 function smsProviderFor(provider:"5sim"|"tiger",enabled:boolean,five:boolean,tiger:boolean){
  if(enabled)return provider;
  return five?"5sim":"tiger";
 }
 return <div className="provider-control-stack">
  <Table title="SMS Network Control">
   <div className="provider-control-intro"><span className="provider-control-pulse">●</span><div><b>One control plane</b><small>The active network owns catalog, pricing, stock, number purchase, OTP checks, cancellation and developer API traffic. Existing orders remain pinned to their original provider.</small></div></div>
   <div className="provider-control-grid">
    {(["5sim","tiger"] as const).map(id=>{
      const is5=id==="5sim",enabled=is5?s.provider5simEnabled!==false:s.providerTigerEnabled!==false,active=s.smsProvider===id;
      const p=stats.providers.find(x=>x.name.toLowerCase().replace(/\s/g,"")===id);
      return <div className={"provider-control-card "+(active?"is-active ":"")+(enabled?"":"is-disabled")} key={id}>
       <div className="provider-control-head"><div className={"provider-logo "+id}>{is5?"5":"T"}</div><div><b>{is5?"5SIM":"Tiger SMS"}</b><small>{active?"ACTIVE ROUTING":"STANDBY / OFF"}</small></div><span className={"provider-status "+(enabled?"on":"off")}>{enabled?"ON":"OFF"}</span></div>
       <div className="provider-control-copy">{active?"This provider currently controls Numelixa's live SMS network.":"Enable this network to make it available for routing."}</div>
       <div className="provider-control-actions">
        <button className={active?"primary-btn":"secondary-btn"} disabled={busy||(!enabled&&active)} onClick={()=>apply(id,true)}>{active?"Active":"Make active"}</button>
        <button className="secondary-btn" disabled={busy||!enabled||active} onClick={()=>apply(id,false)}>Turn off</button>
       </div>
       <div className="provider-balance"><span>LIVE BALANCE</span><strong>{p?.balance!==undefined?"$"+Number(p.balance).toFixed(4):"Balance unavailable"}</strong>{p?.balanceError&&<small className="provider-balance-error">{p.balanceError}</small>}</div>
      </div>
    })}
   </div>
   {msg&&<div className="error-box">{msg}</div>}
  </Table>
  <Table title="Provider services">
   <div className="admin-cap-grid"><div>Live catalog<small>Countries, services, stock and prices follow the active provider.</small></div><div>Number ordering<small>Customer purchases route through the active provider automatically.</small></div><div>OTP lifecycle<small>Check, finalize and cancel use the provider attached to each order.</small></div><div>Developer API<small>API orders use the same active Numelixa routing layer.</small></div></div>
  </Table>
 </div>
}


function AdminPayments(){
 const[state,setState]=useState<any>(null),[clientId,setClientId]=useState(""),[secretKey,setSecretKey]=useState(""),[webshareHost,setWebshareHost]=useState(""),[websharePort,setWebsharePort]=useState(""),[webshareUsername,setWebshareUsername]=useState(""),[websharePassword,setWebsharePassword]=useState(""),[binanceApiKey,setBinanceApiKey]=useState(""),[binanceApiSecret,setBinanceApiSecret]=useState(""),[busy,setBusy]=useState(false),[msg,setMsg]=useState(""),[msgError,setMsgError]=useState(false),[binanceTest,setBinanceTest]=useState<any>(null),[cardOpen,setCardOpen]=useState(false),[cardApproved,setCardApproved]=useState(false),[cardFeeRate,setCardFeeRate]=useState(40);
 async function load(){const d=await fetch("/api/admin/payments",{cache:"no-store"}).then(r=>r.json());if(d.ok){setState(d);setCardOpen(d.cardPayment?.open===true);setCardApproved(d.cardPayment?.approved===true);setCardFeeRate(Number(d.cardPayment?.surchargePercent??40));setWebshareHost((old:string)=>old||d.binance?.webshareHost||"");setWebsharePort((old:string)=>old||d.binance?.websharePort||"");}}
 useEffect(()=>{
  load();
  const refreshId=window.setInterval(load,30000);
  const tickId=window.setInterval(()=>setState((old:any)=>old?({...old,payments:(old.payments||[]).map((p:any)=>p.status==="pending"?({...p,secondsRemaining:Math.max(0,Number(p.secondsRemaining||0)-1)}):p)}):old),1000);
  return()=>{window.clearInterval(refreshId);window.clearInterval(tickId)};
 },[]);
 async function saveCardSettings(){setBusy(true);setMsg("");setMsgError(false);try{const r=await fetch("/api/admin/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save_card_settings",open:cardOpen,surchargeApproved:cardApproved,surchargePercent:cardFeeRate})});const d=await r.json();setMsg(d.ok?(cardOpen?"Visa / Mastercard checkout opened.":"Visa / Mastercard checkout closed."):(d.error||"Unable to save card settings."));setMsgError(!d.ok);if(d.ok)await load();}catch{setMsg("Unable to save card payment settings.");setMsgError(true)}finally{setBusy(false)}}
 async function save(){setBusy(true);setMsg("");try{const d=await fetch("/api/admin/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save_paypal",clientId,secretKey})}).then(r=>r.json());setMsg(d.ok?"PayPal credentials saved and webhook connected.":d.error||"Unable to save PayPal.");if(d.ok){setClientId("");setSecretKey("");await load();}}finally{setBusy(false)}}
 async function saveBinanceConnection(){
  setBusy(true);setMsg("");setMsgError(false);setBinanceTest(null);
  try{
   const response=await fetch("/api/admin/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save_binance_connection",webshareHost,websharePort,webshareUsername,websharePassword,apiKey:binanceApiKey,apiSecret:binanceApiSecret})});
   const d=await response.json();setMsg(d.ok?(d.message||"Webshare and Binance settings saved."):d.error||"Unable to save Webshare settings.");setMsgError(!d.ok);
   if(d.ok){setWebshareUsername("");setWebsharePassword("");setBinanceApiKey("");setBinanceApiSecret("");await load();}
  }catch{setMsg("Unable to save Webshare and Binance settings.");setMsgError(true)}finally{setBusy(false)}
 }
 async function testBinance(){
  setBusy(true);setMsg("");setMsgError(false);setBinanceTest(null);
  try{const response=await fetch("/api/admin/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"test_binance"})});const d=await response.json();
   setBinanceTest(d);setMsg(d.ok?d.message:d.error||"Binance connection test failed.");setMsgError(!d.ok);
  }catch{setMsg("Unable to contact the Binance test endpoint.");setMsgError(true)}finally{setBusy(false)}
 }
 async function activate(provider:"paypal"|"nowpayments"|"binance"){setBusy(true);setMsg("");setMsgError(false);try{const response=await fetch("/api/admin/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"activate",provider})});const d=await response.json();setMsg(d.ok?"Payment method switched to "+(provider==="paypal"?"PayPal":provider==="binance"?"Binance Personal API":"NOWPayments")+".":d.error||"Unable to switch payment method.");setMsgError(!d.ok);if(d.ok)await load();}catch{setMsg("Unable to reach payment settings. Please try again.");setMsgError(true)}finally{setBusy(false)}}
 async function orderAction(p:any,operation:"cancel"|"activate"){if(operation==="cancel"&&!confirm("Cancel payment order "+p.orderId+" and release its amount reservation?"))return;setBusy(true);setMsg("");setMsgError(false);try{const response=await fetch("/api/admin/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"payment_order_action",orderId:p.orderId,operation})});const d=await response.json();setMsg(d.ok?(d.message||"Payment order updated."):(d.error||"Unable to update payment order."));setMsgError(!d.ok);if(d.ok)await load();}catch{setMsg("Unable to update payment order. Please try again.");setMsgError(true)}finally{setBusy(false)}}
 async function clearAllPayments(){if(!confirm("CLEAR ALL payment orders? This permanently removes pending, cancelled, expired and paid payment records from the Admin Payment orders list. Paid history will also be deleted. This cannot be undone."))return;setBusy(true);setMsg("");setMsgError(false);try{const response=await fetch("/api/admin/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"clear_all_payment_orders"})});const d=await response.json();setMsg(d.ok?"All payment orders cleared.":d.error||"Unable to clear payment orders.");setMsgError(!d.ok);if(d.ok)await load()}catch{setMsg("Unable to clear payment orders. Please try again.");setMsgError(true)}finally{setBusy(false)}}
 if(!state)return <Table title="Payment methods"><div className="country-loading">Loading payment settings…</div></Table>;
 const pendingPayments=(state.payments||[]).filter((p:any)=>p.status==="pending");
 const otherPayments=(state.payments||[]).filter((p:any)=>p.status!=="pending");
 return <div className="admin-payment-stack">
  <div style={{display:"flex",justifyContent:"flex-end",gap:10,alignItems:"center",flexWrap:"wrap"}}><button className="secondary-btn" disabled={busy||!(state.payments||[]).length} onClick={clearAllPayments}>Clear all payment orders</button></div>
  <Table title={"Pending crypto payment orders ("+pendingPayments.length+")"}>
   <p className="admin-help">Live pending Binance deposits. Time remaining updates every second; the list refreshes from the payment database every 30 seconds.</p>
   {!pendingPayments.length?<div className="country-loading">No pending USDT payments right now.</div>:pendingPayments.map((p:any)=><div key={p.orderId} className="admin-order-card" style={{marginBottom:12,border:"1px solid #284766",borderRadius:16,padding:16}}>
    <div className="admin-order-head"><b>${Number(p.baseAmount).toFixed(2)} USD · {Number(p.exactAmount).toFixed(8)} {p.currency||"USDT"}</b><span className="status active">PENDING</span></div>
    <div className="admin-order-meta"><span>Network: {p.network||"—"}</span><span>Package price: ${Number(p.baseAmount).toFixed(2)}</span><span>User ID: {p.userId||"—"}</span></div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginTop:12}}>
     <div><small style={{display:"block",opacity:.75}}>TIME REMAINING</small><strong style={{fontSize:24,fontVariantNumeric:"tabular-nums",color:Number(p.secondsRemaining)<=120?"#ffba72":"#7debd2"}}>{String(Math.floor(Number(p.secondsRemaining||0)/60)).padStart(2,"0")}:{String(Number(p.secondsRemaining||0)%60).padStart(2,"0")}</strong></div>
     <div><small style={{display:"block",opacity:.75}}>EXPIRES</small><strong>{p.expiresAt?new Date(p.expiresAt).toLocaleString():"—"}</strong></div>
    </div>
    <small style={{display:"block",marginTop:8,opacity:.65}}>Order: {p.orderId}</small>
    <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}><button className="secondary-btn" disabled={busy} onClick={()=>orderAction(p,"cancel")}>Cancel order & release amount</button></div>
   </div>)}
  </Table>
  <Table title={"Payment orders — history ("+otherPayments.length+")"}>
   <p className="admin-help">Cancelled and expired orders release their amount slot. Reactivating an order is allowed only when its exact amount is not reserved by another active checkout. Paid orders are read-only.</p>
   {!otherPayments.length?<div className="country-loading">No previous payment orders.</div>:otherPayments.map((p:any)=><div key={p.orderId} className="admin-order-card" style={{marginBottom:10,border:"1px solid #284766",borderRadius:14,padding:14}}>
    <div className="admin-order-head"><b>${Number(p.baseAmount).toFixed(2)} USD · {Number(p.exactAmount).toFixed(8)} {p.currency}</b><span className={"status "+(p.status==="paid"?"active":"")}>{String(p.status).toUpperCase()}</span></div>
    <div className="admin-order-meta"><span>Package price: ${Number(p.baseAmount).toFixed(2)}</span><span>Network: {p.network||"—"}</span><span>Created: {p.createdAt?new Date(p.createdAt).toLocaleString():"—"}</span></div>
    <small style={{display:"block",marginTop:8,opacity:.65}}>Order: {p.orderId}</small>
    {p.status!=="paid"&&<div style={{marginTop:10}}><button className="secondary-btn" disabled={busy} onClick={()=>orderAction(p,"activate")}>Activate order</button></div>}
   </div>)}
  </Table>
  <div className="admin-two-col">
  <Table title="Mastercard / Visa Control">
   <div className="payment-provider-card"><div><b>Card checkout visibility</b><small>{state.cardPayment?.configured?"Sifalo hosted checkout is configured. Card details are entered on Sifalo's protected checkout page.":"Sifalo API credentials are not configured in Vercel yet."}</small></div><strong style={{color:cardOpen?"#5ee6c2":"#ffbd8b"}}>{cardOpen?"OPEN":"CLOSED"}</strong></div>
   <label style={{display:"flex",alignItems:"center",gap:10,margin:"14px 0",color:"#eaf3ff"}}><input type="checkbox" checked={cardOpen} onChange={e=>setCardOpen(e.target.checked)}/> Open Visa / Mastercard option for customers</label>
   <label style={{display:"flex",alignItems:"flex-start",gap:10,margin:"12px 0",color:"#b9cbe0",fontSize:13,lineHeight:1.6}}><input type="checkbox" checked={cardApproved} onChange={e=>setCardApproved(e.target.checked)} style={{marginTop:3}}/> I confirm the configured card surcharge and its fee/tax treatment have been reviewed and are permitted by applicable law and card-network rules.</label>
   <div className="admin-form" style={{marginTop:12}}><label>Total card surcharge (%)<input type="number" min="0" step="0.01" value={cardFeeRate} onChange={e=>setCardFeeRate(Math.max(0,Number(e.target.value)||0))}/></label><p className="admin-help">The total surcharge is {cardFeeRate.toFixed(2)}%. It is allocated proportionally across VAT allocation (37.5%), card processing (50%) and other service charges (12.5%). Change this value to set the total fee.</p></div>
   <button className="primary-btn" disabled={busy} onClick={saveCardSettings}>{busy?"Saving…":"Save Mastercard Control"}</button>
   {msg&&<div className={msgError?"error-box":"success-box"} style={{marginTop:10}}>{msg}</div>}
  </Table>
  <Table title="Active payment method">
   <div className="payment-provider-card"><div><b>NOWPayments</b><small>Existing crypto payment method</small></div><button className={state.activeProvider==="nowpayments"?"primary-btn":"secondary-btn"} disabled={busy||!state.nowpayments.configured} onClick={()=>activate("nowpayments")}>{state.activeProvider==="nowpayments"?"OPEN NOWPAYMENTS":"Open NOWPayments"}</button></div>
   <div className="payment-provider-card"><div><b>PayPal</b><small>PayPal REST API · dynamic checkout + webhook</small></div><button className={state.activeProvider==="paypal"?"primary-btn":"secondary-btn"} disabled={busy||!state.paypal.configured} onClick={()=>activate("paypal")}>{state.activeProvider==="paypal"?"OPEN PAYPAL":"Open PayPal"}</button></div>
   <p className="admin-help">Only one payment method is active at a time. Switching methods does not alter existing pending payments.</p>
   {msg&&<div className={msgError?"error-box":"success-box"}>{msg}</div>}
  <div className="payment-provider-card"><div><b>Binance Personal API · Webshare proxy</b><small>{state.binance?.configured?"Binance credentials and Webshare proxy configured · server-side routing enabled":"Configure Binance API credentials and Webshare proxy below before activating payments."}</small></div><button className={state.activeProvider==="binance"?"primary-btn":"secondary-btn"} disabled={busy||!state.binance?.configured} onClick={()=>activate("binance")}>{busy?"Activating…":state.activeProvider==="binance"?"BINANCE PERSONAL ACTIVE":"Activate Binance Personal"}</button></div>
   <div className="admin-form" style={{marginTop:14}}>
    <label>Webshare proxy host / IP<input value={webshareHost} onChange={e=>setWebshareHost(e.target.value)} placeholder="Webshare host or static proxy IP" autoComplete="off"/></label>
    <label>Webshare port<input value={websharePort} onChange={e=>setWebsharePort(e.target.value)} placeholder="Proxy port" inputMode="numeric" autoComplete="off"/></label>
    <label>Webshare username<input value={webshareUsername} onChange={e=>setWebshareUsername(e.target.value)} placeholder={state.binance?.webshareUsernamePreview||"Username (leave blank to keep saved)"} autoComplete="off"/></label>
    <label>Webshare password<input value={websharePassword} onChange={e=>setWebsharePassword(e.target.value)} placeholder="Password (leave blank to keep saved)" type="password" autoComplete="new-password"/></label>
    <label>Binance API key<input value={binanceApiKey} onChange={e=>setBinanceApiKey(e.target.value)} placeholder={state.binance?.apiKeyPreview||"Binance API key"} autoComplete="off"/></label>
    <label>Binance API secret<input value={binanceApiSecret} onChange={e=>setBinanceApiSecret(e.target.value)} placeholder="Secret (leave blank to keep saved)" type="password" autoComplete="new-password"/></label>
    <button className="primary-btn" disabled={busy||!webshareHost||!websharePort} onClick={saveBinanceConnection}>{busy?"Saving settings…":"Save Webshare & Binance settings"}</button>
   </div>
   <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",marginTop:12}}><button className="secondary-btn" disabled={busy||!state.binance?.configured} onClick={testBinance}>{busy?"Testing Binance…":"Test Binance via Webshare"}</button>{binanceTest?.ok&&<small>Network: {binanceTest.network} · Address: {binanceTest.addressPreview}</small>}</div>
   <p className="admin-help">All Binance API calls (including asset prices, network lookup, deposit addresses and deposit reconciliation) route through Webshare from the server. Credentials are encrypted before being stored in the database and are never returned to the browser. Use a Binance API key with wallet/deposit read permissions only; do not enable withdrawals or trading. Leave secret fields blank to keep saved credentials.</p>
  </Table>
  <Table title="PayPal credentials">
   <div className="admin-form">
    <label>Client ID<input value={clientId} onChange={e=>setClientId(e.target.value)} placeholder={state.paypal.clientId||"Paste PayPal Client ID"} autoComplete="off"/></label>
    <label>Secret Key<input value={secretKey} onChange={e=>setSecretKey(e.target.value)} placeholder="Paste PayPal Secret Key" type="password" autoComplete="new-password"/></label>
    <button className="primary-btn" disabled={busy||!clientId||!secretKey} onClick={save}>{busy?"Connecting PayPal…":"Save PayPal & connect webhook"}</button>
    <small>Credentials are stored server-side encrypted and are never returned to the browser after saving. PayPal payments use dynamic Orders and completed-capture verification.</small>
   </div>
  </Table>
  </div>
 </div>
}


function AdminMastercardControl(){
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[open,setOpen]=useState(false),[approved,setApproved]=useState(false),[configured,setConfigured]=useState(false),[feeRate,setFeeRate]=useState(40),[message,setMessage]=useState(""),[isError,setIsError]=useState(false);
 const vatRate=feeRate*.375,processingRate=feeRate*.5,otherRate=feeRate-vatRate-processingRate;
 async function load(){setLoading(true);try{const r=await fetch("/api/admin/payments",{cache:"no-store",credentials:"include"});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Admin authorization required.");setOpen(d.cardPayment?.open===true);setApproved(d.cardPayment?.approved===true);setConfigured(d.cardPayment?.configured===true);setFeeRate(Number(d.cardPayment?.surchargePercent??40));setMessage("");setIsError(false);}catch(e){setMessage(e instanceof Error?e.message:"Unable to load Mastercard settings.");setIsError(true);}finally{setLoading(false);}}
 useEffect(()=>{void load();},[]);
 async function save(){setBusy(true);setMessage("");setIsError(false);try{const r=await fetch("/api/admin/payments",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save_card_settings",open,surchargeApproved:approved,surchargePercent:feeRate})});const d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to save card settings.");setOpen(d.cardPayment?.open===true);setApproved(d.cardPayment?.approved===true);setFeeRate(Number(d.cardPayment?.surchargePercent??feeRate));setMessage(open?"Visa / Mastercard is now OPEN for customers.":"Visa / Mastercard is now CLOSED.");}catch(e){setMessage(e instanceof Error?e.message:"Unable to save Mastercard settings.");setIsError(true);}finally{setBusy(false);}}
 return <div className="admin-payment-stack">
  <Table title="Mastercard Control — Visa / Mastercard">
   <p className="admin-help">This is the customer-facing card payment switch. Turn it ON to show Visa / Mastercard beside Local Payment and Crypto Payment at wallet top-up, or OFF to hide it.</p>
   <div className="payment-provider-card"><div><b>Visa / Mastercard checkout</b><small>{configured?"Hosted payment gateway credentials detected.":"Payment gateway credentials are missing from Vercel; the option cannot be opened yet."}</small></div><strong style={{color:open?"#5ee6c2":"#ffbd8b",fontSize:14}}>{loading?"CHECKING…":open?"OPEN":"CLOSED"}</strong></div>
   <label style={{display:"flex",alignItems:"center",gap:12,margin:"18px 0",padding:16,border:"1px solid #294666",borderRadius:14,color:"#eaf3ff",fontWeight:800}}>
    <input type="checkbox" checked={open} disabled={loading||busy||(!configured&&!open)} onChange={e=>setOpen(e.target.checked)} style={{width:22,height:22,accentColor:"#16b8a5"}}/>
    <span>Enable Visa / Mastercard for customers</span>
   </label>
   <label style={{display:"flex",alignItems:"flex-start",gap:10,margin:"12px 0",padding:14,border:"1px solid #294666",borderRadius:12,color:"#c5d5e8",fontSize:13,lineHeight:1.6}}>
    <input type="checkbox" checked={approved} disabled={loading||busy} onChange={e=>setApproved(e.target.checked)} style={{marginTop:3}}/>
    <span>I confirm that the configured card surcharge and its fee/tax treatment have been reviewed and are permitted by applicable law and card-network rules.</span>
   </label>
   <div className="admin-form" style={{marginTop:14}}>
    <label>Total card surcharge (%)<input type="number" min="0" step="0.01" value={feeRate} disabled={loading||busy} onChange={e=>setFeeRate(Math.max(0,Number(e.target.value)||0))}/></label>
   </div>
   <div className="admin-help" style={{padding:14,borderRadius:12,background:"rgba(24,95,145,.12)"}}>
    <b style={{color:"#eaf3ff"}}>Live fee allocation</b>
    <div style={{display:"flex",justifyContent:"space-between",marginTop:10}}><span>VAT allocation ({vatRate.toFixed(2)}%)</span><b>{vatRate.toFixed(2)}%</b></div>
    <div style={{display:"flex",justifyContent:"space-between",marginTop:6}}><span>Card processing ({processingRate.toFixed(2)}%)</span><b>{processingRate.toFixed(2)}%</b></div>
    <div style={{display:"flex",justifyContent:"space-between",marginTop:6}}><span>Other service charges ({otherRate.toFixed(2)}%)</span><b>{otherRate.toFixed(2)}%</b></div>
    <div style={{display:"flex",justifyContent:"space-between",marginTop:10,paddingTop:10,borderTop:"1px solid #294666",color:"#fff"}}><b>Total surcharge</b><b>{feeRate.toFixed(2)}%</b></div>
    <p style={{margin:"10px 0 0"}}>There is no fixed 40% setting. Change the total percentage above; the customer checkout recalculates the breakdown and final charge.</p>
   </div>
   <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:16}}>
    <button className="primary-btn" disabled={loading||busy||(!configured&&open)||(open&&!approved)||!Number.isFinite(feeRate)||feeRate<0} onClick={save}>{busy?"Saving…":open?"Save & Open Mastercard":"Save Mastercard Control"}</button>
    <button className="secondary-btn" disabled={loading||busy} onClick={()=>void load()}>Refresh status</button>
   </div>
   {message&&<div className={isError?"error-box":"success-box"} style={{marginTop:12}}>{message}</div>}
  </Table>
 </div>;
}
