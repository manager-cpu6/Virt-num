"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import PhoneAuth from "@/components/PhoneAuth";
import GoogleSignIn from "@/components/GoogleSignIn";
import RecaptchaWidget from "@/components/RecaptchaWidget";

function playSuccessTone(){
 try{
  const AudioContextClass=(window as any).AudioContext||(window as any).webkitAudioContext;
  if(!AudioContextClass)return;
  const ctx=new AudioContextClass();
  const play=(frequency:number,start:number,duration:number)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.value=frequency;
   gain.gain.setValueAtTime(0.0001,ctx.currentTime+start);gain.gain.exponentialRampToValueAtTime(0.12,ctx.currentTime+start+0.02);gain.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+start+duration);
   osc.connect(gain);gain.connect(ctx.destination);osc.start(ctx.currentTime+start);osc.stop(ctx.currentTime+start+duration+0.02);
  };
  void ctx.resume();play(660,0,0.12);play(880,0.13,0.18);window.setTimeout(()=>void ctx.close(),500);
 }catch{}
}
export default function Signup(){
 const[n,setN]=useState(""),[referral,setReferral]=useState(""),[m,setM]=useState(""),[p,setP]=useState(""),[e,setE]=useState(""),[loading,setLoading]=useState(false),[method,setMethod]=useState<"email"|"phone">("email"),[phoneEnabled,setPhoneEnabled]=useState(false),[guestEnabled,setGuestEnabled]=useState(false),[guestLoading,setGuestLoading]=useState(false),[success,setSuccess]=useState(""),[captchaEnabled,setCaptchaEnabled]=useState(false),[captchaToken,setCaptchaToken]=useState(""),[captchaResetKey,setCaptchaResetKey]=useState(0),router=useRouter();
 useEffect(()=>{let active=true;fetch("/api/auth/guest-settings",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active)setGuestEnabled(d.enabled===true)}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{const code=new URLSearchParams(window.location.search).get("ref")||"";if(code)setReferral(code);let active=true;fetch("/api/auth/methods",{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active){const enabled=d.phoneEnabled!==false;setPhoneEnabled(enabled);if(!enabled)setMethod("email")}}).catch(()=>{});return()=>{active=false}},[]);
 async function continueAsGuest(){if(guestLoading)return;if(captchaEnabled&&!captchaToken){setE("Please complete the security check first.");return}setGuestLoading(true);setE("");try{const d=await fetch("/api/auth/guest",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({recaptchaToken:captchaToken})}).then(r=>r.json());if(!d.ok)throw new Error(d.error||"Unable to start guest access.");const me=await fetch("/api/me",{cache:"no-store",credentials:"include"});const md=me.ok?await me.json().catch(()=>null):null;if(!md?.user?.id)throw new Error("Guest session could not be verified. Please try again.");try{localStorage.setItem("numelixa:last-login-email",d.email)}catch{}finishSignup("Guest workspace ready.","/dashboard");}catch(err){setE(err instanceof Error?err.message:"Unable to start guest access.")}finally{setGuestLoading(false);if(captchaEnabled)setCaptchaResetKey(v=>v+1)}}
 function finishSignup(message:string,destination:string){
  setSuccess(message);playSuccessTone();window.dispatchEvent(new Event("numelixa-auth-ready"));
  window.setTimeout(()=>router.push(destination),750);
 }
 async function go(){setE("");if(captchaEnabled&&!captchaToken){setE("Please complete the security check first.");return}if(n.trim().length<2||!m.trim()||p.length<8){setE("Please enter your name, a valid email and a password of at least 8 characters.");return}setLoading(true);try{const d=await fetch("/api/auth/signup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:n,email:m,password:p,ref:referral,recaptchaToken:captchaToken})}).then(x=>x.json());if(!d.ok){setE(/smtp|535|authentication failed|private email/i.test(String(d.error||""))?"We couldn’t send your verification email. Your account may not be ready yet; please try again later or contact support.":(d.error||"Signup failed"));return}const sessionResponse=await fetch("/api/me",{cache:"no-store",credentials:"include"});const sessionData=sessionResponse.ok?await sessionResponse.json().catch(()=>null):null;if(!sessionData?.user?.id){setE("Your account was created, but Numelixa could not save your login session. Please try signing in again.");return}finishSignup("Account created. Check your email to verify it.","/verify-email")}catch{setE("Unable to contact Numelixa. Please try again.")}finally{setLoading(false);if(captchaEnabled)setCaptchaResetKey(v=>v+1)}}
 return <div className="auth-page auth-modern">
  <div className="auth-brand"><Link href="/" className="brand-mark"><img src="/numelixa-app-icon.webp" alt="Numelixa" width="42" height="42"/></Link><span>NUMELIXA</span></div>
  <div className="auth-intro"><span className="eyebrow">CREATE YOUR ACCOUNT</span><h1>Start your Numelixa journey.</h1><p>Create an account to manage virtual numbers, SMS and your wallet.</p></div>
  {phoneEnabled&&<div className="auth-method-switch"><button className={method==="email"?"active":""} onClick={()=>setMethod("email")}>Email account</button><button className={method==="phone"?"active":""} onClick={()=>setMethod("phone")}>📱 Phone OTP</button></div>}
  <RecaptchaWidget resetKey={captchaResetKey} onChange={(enabled,token)=>{setCaptchaEnabled(enabled);setCaptchaToken(token)}}/>
  {phoneEnabled&&method==="phone"?<PhoneAuth mode="signup" captchaEnabled={captchaEnabled} captchaToken={captchaToken} onCaptchaReset={()=>setCaptchaResetKey(v=>v+1)}/>:<div className="form-card auth-form">
   <label>Full name<input value={n} onChange={x=>setN(x.target.value)} autoComplete="name" placeholder="Your name"/></label>
   <label>Email<input value={m} onChange={x=>setM(x.target.value)} type="email" autoComplete="email" placeholder="you@example.com"/></label>
   <label>Password<input value={p} onChange={x=>setP(x.target.value)} type="password" autoComplete="new-password" placeholder="At least 8 characters"/></label>
   {e&&<div className="error-box">{e}</div>}
   <button className="primary-btn full" onClick={go} disabled={loading}>{loading?"Creating your account…":"Create account →"}</button>
   <div className="auth-note">A verification code will be sent to your email.</div>
  </div>}
  <div className="google-signin-section" style={{marginTop:20,display:"flex",flexDirection:"column",alignItems:"center",gap:12,width:"100%"}}>
   <div style={{display:"flex",alignItems:"center",gap:12,color:"var(--muted,#7c8999)",fontSize:12,fontWeight:600}}><span style={{height:1,background:"currentColor",opacity:.25,flex:1}}/><span>OR</span><span style={{height:1,background:"currentColor",opacity:.25,flex:1}}/></div>
   <GoogleSignIn captchaToken={captchaToken} onSuccess={()=>finishSignup("Google verification successful.","/dashboard")}/>
   {guestEnabled&&<div className="guest-access-section"><div className="guest-divider"><span>OR CONTINUE AS GUEST</span></div><button type="button" className="guest-access-button" onClick={()=>void continueAsGuest()} disabled={guestLoading}><span className="guest-access-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3.25"/><path d="M5.5 19a6.5 6.5 0 0 1 13 0"/><path d="M19 4v3M17.5 5.5h3"/></svg></span><span><b>{guestLoading?"Preparing your workspace…":"Continue as Guest"}</b><small>Explore Numelixa instantly. No registration form required.</small></span><span className="guest-access-arrow" aria-hidden="true">→</span></button></div>}
  </div>
  <p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p>
  {success&&<div role="status" aria-live="polite" style={{position:"fixed",zIndex:9999,left:"50%",bottom:"calc(26px + env(safe-area-inset-bottom))",transform:"translateX(-50%)",width:"min(92vw,380px)",padding:"15px 18px",borderRadius:18,display:"flex",alignItems:"center",gap:12,background:"#102b24",border:"1px solid rgba(65,220,160,.42)",color:"#eafff4",boxShadow:"0 14px 40px rgba(0,0,0,.28)"}}><span style={{width:34,height:34,borderRadius:"50%",background:"#20b981",color:"#05251a",display:"grid",placeItems:"center",fontSize:22,fontWeight:900}}>✓</span><span style={{fontWeight:650,fontSize:14}}>{success}</span></div>}
 </div>;
}
