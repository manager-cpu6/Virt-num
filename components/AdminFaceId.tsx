"use client";
import {useEffect,useState} from "react";

type FaceSettings={enabled:boolean;engineConfigured:boolean};
export default function AdminFaceId(){
 const [settings,setSettings]=useState<FaceSettings|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [saved,setSaved]=useState("");
 async function load(){
  setError("");
  try{
   const r=await fetch("/api/admin/face-id",{cache:"no-store"});
   const d=await r.json();
   if(!r.ok||!d.ok)throw new Error(d.error||"Unable to load Face ID settings.");
   setSettings({enabled:d.enabled===true,engineConfigured:d.engineConfigured===true});
  }catch(e){setError(e instanceof Error?e.message:"Unable to load Face ID settings.");}
 }
 useEffect(()=>{void load()},[]);
 async function setEnabled(enabled:boolean){
  if(busy)return;
  setBusy(true);setError("");setSaved("");
  try{
   const r=await fetch("/api/admin/face-id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled})});
   const d=await r.json();
   if(!r.ok||!d.ok)throw new Error(d.error||"Unable to save Face ID setting.");
   setSettings({enabled:d.enabled===true,engineConfigured:d.engineConfigured===true});
   setSaved(enabled?"Face ID access gate set to OPEN.":"Face ID access gate set to CLOSE.");
  }catch(e){setError(e instanceof Error?e.message:"Unable to save Face ID setting.");}
  finally{setBusy(false);}
 }
 return <section className="admin-card" style={{maxWidth:900}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap"}}>
   <div><span className="eyebrow">ACCOUNT SECURITY</span><h2 style={{margin:"6px 0"}}>Numelixa Face ID</h2><p className="admin-help">Control the Face ID feature gate for the mobile app.</p></div>
   <span className="status-pill" style={{background:settings?.enabled?"#123d35":"#3a2730",color:settings?.enabled?"#70edc4":"#ff9eae"}}>{settings?settings.enabled?"OPEN":"CLOSED":"LOADING"}</span>
  </div>
  {error&&<p className="error-box">{error}</p>}
  {saved&&<p className="success-box">{saved}</p>}
  <div style={{display:"flex",gap:12,flexWrap:"wrap",marginTop:20}}>
   <button className="primary-btn" disabled={!settings||busy||settings.enabled} onClick={()=>void setEnabled(true)}>{busy?"Saving…":"OPEN Face ID"}</button>
   <button className="secondary-btn" disabled={!settings||busy||!settings.enabled} onClick={()=>void setEnabled(false)}>{busy?"Saving…":"CLOSE Face ID"}</button>
   <button className="secondary-btn" disabled={busy} onClick={()=>void load()}>↻ Refresh</button>
  </div>
  <div style={{marginTop:20,padding:16,borderRadius:14,background:"#111d32",border:"1px solid #293d5b"}}>
   <b style={{color:"#fff"}}>Recognition engine status</b>
   <p className="admin-help" style={{marginBottom:0}}>Not connected. This control currently saves the OPEN/CLOSE gate only. Face enrollment, liveness checks, encrypted face templates and sign-in are not active until the server recognition engine and its credentials are configured and tested.</p>
  </div>
 </section>;
}
