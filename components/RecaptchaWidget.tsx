"use client";
import {useEffect,useRef,useState} from "react";
type Props={onChange:(enabled:boolean,token:string)=>void;resetKey?:number};
declare global{interface Window{turnstile?:{render:(container:HTMLElement,options:Record<string,unknown>)=>string;reset:(id?:string)=>void;remove:(id:string)=>void};}}
const SCRIPT_ID="cloudflare-turnstile-api";
export default function RecaptchaWidget({onChange,resetKey=0}:Props){
 const host=useRef<HTMLDivElement|null>(null),widget=useRef<string|null>(null),callback=useRef(onChange);
 const [enabled,setEnabled]=useState(false),[siteKey,setSiteKey]=useState(""),[error,setError]=useState("");
 useEffect(()=>{callback.current=onChange},[onChange]);
 useEffect(()=>{
  let cancelled=false;
  fetch("/api/auth/recaptcha",{cache:"no-store"}).then(r=>r.json()).then(d=>{
   if(cancelled)return;
   if(d.enabled===true&&typeof d.siteKey==="string"&&d.siteKey){setSiteKey(d.siteKey);setEnabled(true)}
   else{setEnabled(false);callback.current(false,"")}
  }).catch(()=>{if(!cancelled){setError("Security verification could not be loaded.");callback.current(false,"")}});
  return()=>{cancelled=true};
 },[]);
 useEffect(()=>{
  if(!enabled||!siteKey||!host.current)return;
  let cancelled=false,script=document.getElementById(SCRIPT_ID) as HTMLScriptElement|null;
  const render=()=>{
   if(cancelled||!host.current||!window.turnstile)return;
   if(widget.current){try{window.turnstile.remove(widget.current)}catch{}widget.current=null}
   host.current.innerHTML="";
   widget.current=window.turnstile.render(host.current,{
    sitekey:siteKey,theme:"dark",size:"normal",appearance:"always",
    callback:(token:string)=>{setError("");callback.current(true,token)},
    "expired-callback":()=>callback.current(true,""),
    "timeout-callback":()=>callback.current(true,""),
    "error-callback":()=>{callback.current(true,"");setError("Cloudflare verification could not complete. Reload the check and try again.");return true}
   });
  };
  if(window.turnstile)render();
  else{
   if(!script){script=document.createElement("script");script.id=SCRIPT_ID;script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";script.async=true;script.defer=true;document.head.appendChild(script)}
   script.addEventListener("load",render);
   script.addEventListener("error",()=>{if(!cancelled)setError("Cloudflare verification could not load. Check your connection.")},{once:true});
  }
  return()=>{cancelled=true;if(script)script.removeEventListener("load",render);if(widget.current&&window.turnstile){try{window.turnstile.remove(widget.current)}catch{}widget.current=null}};
 },[enabled,siteKey,resetKey]);
 if(!enabled)return null;
 return <div className="turnstile-verification" style={{width:"100%",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:8,margin:"18px 0",minHeight:78}}>
  <div ref={host} style={{minHeight:65,maxWidth:"100%"}}/>
  {error&&<span role="status" style={{color:"#fda4af",fontSize:12,textAlign:"center"}}>{error}</span>}
 </div>;
}
