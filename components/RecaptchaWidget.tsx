"use client";
import {useEffect,useRef,useState} from "react";
declare global{interface Window{turnstile?:any}}
type Props={onChange:(enabled:boolean,token:string)=>void;resetKey?:number};
export default function RecaptchaWidget({onChange,resetKey=0}:Props){
 const host=useRef<HTMLDivElement|null>(null),widget=useRef<string|null>(null),callback=useRef(onChange);
 const[enabled,setEnabled]=useState(false),[status,setStatus]=useState("");
 callback.current=onChange;
 useEffect(()=>{
  let active=true,script:HTMLScriptElement|null=null;
  const clear=()=>{if(active)callback.current(true,"")};
  fetch("/api/auth/recaptcha",{cache:"no-store"}).then(r=>r.json()).then(data=>{
   if(!active)return;
   const required=data.enabled===true;
   setEnabled(required);
   callback.current(required,"");
   if(!required)return;
   if(!data.siteKey||!host.current){setStatus("Security verification is unavailable. Please try again later.");return}
   const render=()=>{
    if(!active||!host.current||!window.turnstile||widget.current!==null)return;
    try{
     widget.current=window.turnstile.render(host.current,{
      sitekey:data.siteKey,theme:"dark",size:"flexible",appearance:"interaction-only",action:"auth",
      callback:(token:string)=>{if(active){setStatus("");callback.current(true,String(token||""))}},
      "expired-callback":clear,
      "error-callback":()=>{if(active){setStatus("Cloudflare verification could not load. Check your connection and retry.");clear()}}
     });
    }catch{if(active)setStatus("Cloudflare verification could not be displayed. Please refresh and try again.")}
   };
   if(window.turnstile?.render){window.turnstile.ready(render);return}
   script=document.querySelector<HTMLScriptElement>('script[data-numelixa-turnstile="true"]');
   if(!script){
    script=document.createElement("script");
    script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async=true;script.defer=true;script.dataset.numelixaTurnstile="true";
    document.head.appendChild(script);
   }
   script.addEventListener("load",()=>{if(active&&window.turnstile)window.turnstile.ready(render)},{once:true});
   script.addEventListener("error",()=>{if(active)setStatus("Cloudflare verification could not load. Please check your connection.")},{once:true});
   if(window.turnstile?.render)window.turnstile.ready(render);
  }).catch(()=>{if(active){setEnabled(false);callback.current(false,"");setStatus("Unable to load security settings.")}});
  return()=>{
   active=false;
   if(widget.current!==null&&window.turnstile){try{window.turnstile.remove(widget.current)}catch{}}
   widget.current=null;
   callback.current(false,"");
  };
 },[resetKey]);
 if(!enabled&&!status)return null;
 return <div className="turnstile-security" style={{width:"100%",display:"flex",flexDirection:"column",alignItems:"center",gap:8,margin:"12px 0"}}>
  <div style={{fontSize:11,fontWeight:700,letterSpacing:".09em",textTransform:"uppercase",color:"var(--muted,#94a3b8)"}}>Protected by Cloudflare</div>
  <div ref={host} style={{minHeight:enabled?66:0,maxWidth:"100%"}} aria-label="Cloudflare Turnstile verification"/>
  {status&&<p role="status" style={{fontSize:12,color:"#f59e0b",textAlign:"center",margin:0}}>{status}</p>}
 </div>;
}
