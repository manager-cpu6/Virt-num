"use client";
import {useEffect,useState} from "react";
export default function AdminRecaptcha(){
 const[enabled,setEnabled]=useState(false),[configured,setConfigured]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 async function load(){try{const r=await fetch("/api/admin/recaptcha",{cache:"no-store"}),d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to load reCAPTCHA settings.");setEnabled(d.enabled===true);setConfigured(d.configured===true)}catch(e){setError(e instanceof Error?e.message:"Unable to load settings.")}}
 useEffect(()=>{void load()},[]);
 async function change(next:boolean){
  setBusy(true);setError("");setMessage("");
  try{const r=await fetch("/api/admin/recaptcha",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled:next})}),d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||"Unable to update reCAPTCHA.");setEnabled(d.enabled===true);setConfigured(d.configured===true);setMessage(next?"reCAPTCHA protection is now ON for sign-in, registration, guest access and phone OTP requests.":"reCAPTCHA protection is OFF. Normal authentication remains available.");}
  catch(e){setError(e instanceof Error?e.message:"Unable to update reCAPTCHA settings.")}
  finally{setBusy(false)}
 }
 return <div className="admin-two-col">
  <div className="admin-card"><span className="eyebrow">BOT & ACCOUNT PROTECTION</span><h2>Google reCAPTCHA</h2><p>Require a Google security challenge before account sign-in, registration, guest sessions and phone OTP requests. Genuine users can complete the checkbox; automated traffic without a valid token is rejected.</p>
   <div className="security-mode-card"><div><b>Protection status</b><small>{enabled?"Challenge required on supported authentication actions.":"Authentication is running without the reCAPTCHA challenge."}</small></div><button className={enabled?"primary-btn":"secondary-btn"} disabled={busy||(!configured&&!enabled)} onClick={()=>void change(!enabled)}>{busy?"Saving…":enabled?"Turn OFF":"Turn ON"}</button></div>
   <div className="security-mode-card"><div><b>Secret key connection</b><small>{configured?"RECAPTCHA_SECRET_KEY is present in the Vercel project environment.":"RECAPTCHA_SECRET_KEY is missing. Add it to Vercel Production and redeploy before enabling."}</small></div><span className={configured?"admin-tag":"wallet-package-count-warning"}>{configured?"Configured":"Not configured"}</span></div>
   {error&&<div className="error-box">{error}</div>}{message&&<div className="success-box">{message}</div>}
  </div>
  <div className="admin-card"><h2>reCAPTCHA setup</h2><p className="admin-help">The public site key is already connected to the Numelixa sign-in pages.</p><label>Public site key<input readOnly value="6Lc2vz4uAAAAAAXFrcrTxg-FiP5yCKcP-1GbCmjV"/></label><p className="admin-help">In Vercel → virt-num → Settings → Environment Variables, add <b>RECAPTCHA_SECRET_KEY</b> with the private key from Google. Select Production (and Preview if you test there), save, then redeploy. Never put the secret key in website code, Android APKs, GitHub, or this admin screen.</p><p className="admin-help">Use the Google reCAPTCHA v2 checkbox key type and register numelixa.com and its subdomains as allowed domains.</p></div>
 </div>
}
