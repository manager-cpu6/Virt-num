import {collection} from "@/lib/mongo";

export const TURNSTILE_SITE_KEY="0x4AAAAAAGe1Bq-QyLNVuDpn";
const SECRET_KEY=()=>String(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY||"").trim();

export async function recaptchaIsEnabled():Promise<boolean>{
 const secret=SECRET_KEY();
 if(!secret)return false;
 try{
  const row=await (await collection<any>("settings")).findOne({_id:"recaptcha"});
  return row?.enabled===true;
 }catch{return false;}
}
export async function recaptchaPublicSettings(){
 const enabled=await recaptchaIsEnabled();
 return {enabled,siteKey:TURNSTILE_SITE_KEY,provider:"cloudflare-turnstile"};
}
export async function verifyRecaptchaToken(token:string,headers?:Headers):Promise<boolean>{
 const enabled=await recaptchaIsEnabled();
 if(!enabled)return true;
 if(!token||token.length>2048)return false;
 const secret=SECRET_KEY();
 if(!secret)return false;
 try{
  const form=new URLSearchParams();
  form.set("secret",secret);form.set("response",token);
  const forwarded=headers?.get("cf-connecting-ip")||headers?.get("x-forwarded-for")?.split(",")[0]?.trim();
  if(forwarded)form.set("remoteip",forwarded);
  const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{
   method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form.toString(),cache:"no-store",
   signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)return false;
  const result=await response.json() as {success?:boolean;hostname?:string;action?:string};
  return result.success===true&&(!result.hostname||["numelixa.com","www.numelixa.com"].includes(result.hostname));
 }catch{return false;}
}
export async function recaptchaFailureResponse(){return null;}
