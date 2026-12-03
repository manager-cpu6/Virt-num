"use client";
import {useEffect,useRef} from "react";
declare global{interface Window{grecaptcha?:any}}
type Props={onChange:(enabled:boolean,token:string)=>void;resetKey?:number};
export default function RecaptchaWidget({onChange,resetKey=0}:Props){
 const host=useRef<HTMLDivElement|null>(null),widget=useRef<number|null>(null),callback=useRef(onChange);
 callback.current=onChange;
 useEffect(()=>{
  let active=true,enabled=false;
  const clear=()=>{if(active)callback.current(enabled,"")};
  fetch("/api/auth/recaptcha",{cache:"no-store"}).then(r=>r.json()).then(data=>{
   if(!active)return;
   enabled=data.enabled===true;
   callback.current(enabled,"");
   if(!enabled)return;
   if(!data.siteKey||!host.current){callback.current(true,"");return}
   const render=()=>{
    if(!active||!host.current||!window.grecaptcha||widget.current!==null)return;
    try{
     widget.current=window.grecaptcha.render(host.current,{sitekey:data.siteKey,theme:"dark",callback:(token:string)=>callback.current(true,String(token||"")), "expired-callback":clear,"error-callback":clear});
    }catch{callback.current(true,"")}
   };
   if(window.grecaptcha?.render){window.grecaptcha.ready(render);return}
   let script=document.querySelector<HTMLScriptElement>('script[data-numelixa-recaptcha="true"]');
   if(!script){script=document.createElement("script");script.src="https://www.google.com/recaptcha/api.js?render=explicit";script.async=true;script.defer=true;script.dataset.numelixaRecaptcha="true";document.head.appendChild(script)}
   script.addEventListener("load",()=>{if(active&&window.grecaptcha)window.grecaptcha.ready(render)},{once:true});
   script.addEventListener("error",()=>{if(active)callback.current(true,"")},{once:true});
  }).catch(()=>{if(active)callback.current(false,"")});
  return()=>{active=false;callback.current(false,"");widget.current=null};
 },[resetKey]);
 return <div className="recaptcha-widget" ref={host} aria-label="reCAPTCHA security verification"/>;
}
