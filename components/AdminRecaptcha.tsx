"use client";
import {useEffect,useState} from "react";
export default function AdminRecaptcha(){
 const[enabled,setEnabled]=useState(false),[configured,setConfigured]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 async function load(){try{const r=await fetch("/api/admin/recaptcha",{cache:"no-store"}),d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to load Turnstile settings.");setEnabled(d.enabled===true);setConfigured(d.configured===true)}catch(e){setError(e instanceof Error?e.message:"Unable to load settings.")}}
 useEffect(()=>{void load()},[]);
 async function change(next:boolean){
  setBusy(true);setError("");setMessage("");
  try{const r=await fetch("/api/admin/recaptcha",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled:next})}),d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to update Turnstile.");setEnabled(d.enabled===true);setConfigured(d.configured===true);setMessage(next?"Cloudflare Turnstile is ON for supported sign-in, registration, guest access and phone OTP requests.":"Cloudflare Turnstile is OFF. Normal authentication remains available.");}
  catch(e){setError(e instanceof Error?e.message:"Unable to update settings.")}
  finally{setBusy(false)}
 }
 return <div className="admin-two-col">
  <div className="admin-card"><span className="eyebrow">BOT & ACCOUNT PROTECTION</span><h2>Cloudflare Turnstile</h2><p>Use Cloudflare's managed verification on supported sign-in, registration, guest access and phone OTP actions. Turnstile usually verifies genuine visitors without an interactive puzzle; Cloudflare may show a challenge when needed.</p>
   <div className="security-mode-card"><div><b>Protection status</b><small>{enabled?"Turnstile verification is required on supported authentication actions.":"Authentication is running without Turnstile verification."}</small></div><button className={enabled?"primary-btn":"secondary-btn"} disabled={busy||(!configured&&!enabled)} onClick={()=>void change(!enabled)}>{busy?"Saving…":enabled?"Turn OFF":"Turn ON"}</button></div>
   <div className="security-mode-card"><div><b>Secret key connection</b><small>{configured?"CLOUDFLARE_TURNSTILE_SECRET_KEY is present in the Vercel project environment.":"CLOUDFLARE_TURNSTILE_SECRET_KEY is missing. Add it to Vercel Production and redeploy before enabling."}</small></div><span className={configured?"admin-tag":"wallet-package-count-warning"}>{configured?"Configured":"Not configured"}</span></div>
   {error&&<div className="error-box">{error}</div>}{message&&<div className="success-box">{message}</div>}
  </div>
  <div className="admin-card"><h2>Turnstile site configuration</h2><p className="admin-help">The Cloudflare public site key is connected to the Numelixa authentication pages.</p><label>Public site key<input readOnly value="0x4AAAAAAGe1Bq-QyLNVuDpn"/></label><p className="admin-help">In Vercel → virt-num → Settings → Environment Variables, add <b>CLOUDFLARE_TURNSTILE_SECRET_KEY</b> using the private secret from your Cloudflare Turnstile widget. Select Production (and Preview if needed), save, then redeploy. Never put the secret key in website code, Android APKs, or GitHub.</p><p className="admin-help">In Cloudflare Turnstile, make sure the widget allows <b>numelixa.com</b> and any exact subdomains you use for authentication. The public site key is safe to display; the secret key must remain private.</p></div>
 </div>
}
