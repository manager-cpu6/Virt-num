import {collection} from "@/lib/mongo";

export const TURNSTILE_SITE_KEY="0x4AAAAAAGe1Bq-QyLNVuDpn";

export async function recaptchaIsEnabled(){
 // Keep authentication available until the Cloudflare private key is configured.
 if(!String(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY||"").trim())return false;
 const row=await (await collection<any>("settings")).findOne({_id:"recaptcha"});
 return row?.enabled===true;
}

export async function recaptchaPublicSettings(){
 return {enabled:await recaptchaIsEnabled(),siteKey:TURNSTILE_SITE_KEY,provider:"cloudflare-turnstile"};
}

export async function verifyRecaptchaToken(token:string,headers?:Headers):Promise<boolean>{
 const enabled=await recaptchaIsEnabled();
 if(!enabled)return true;
 const secret=String(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY||"").trim();
 if(!secret||!token)return false;
 try{
  const body=new FormData();
  body.set("secret",secret);
  body.set("response",token);
  const remoteIp=String(headers?.get("x-forwarded-for")||"").split(",")[0].trim();
  if(remoteIp)body.set("remoteip",remoteIp);
  const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{
   method:"POST",body,cache:"no-store",signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)return false;
  const result=await response.json() as {success?:boolean;hostname?:string;action?:string};
  if(result.success!==true)return false;
  const hostname=String(result.hostname||"").toLowerCase();
  const allowed=hostname==="numelixa.com"||hostname.endsWith(".numelixa.com")||hostname.endsWith(".vercel.app")||hostname==="localhost";
  return allowed&&( !result.action || result.action==="auth" );
 }catch(error){
  console.error("[TURNSTILE VERIFY]",error instanceof Error?error.message:"verification unavailable");
  return false;
 }
}

export async function recaptchaFailureResponse(){
 const enabled=await recaptchaIsEnabled();
 if(!enabled)return null;
 return {ok:false,error:"Please complete the Cloudflare security check and try again.",code:"TURNSTILE_REQUIRED"};
}
