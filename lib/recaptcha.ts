import {collection} from "@/lib/mongo";

export const RECAPTCHA_SITE_KEY="6Lc2vz4uAAAAAAXFrcrTxg-FiP5yCKcP-1GbCmjV";

export async function recaptchaIsEnabled(){
 const row=await (await collection<any>("settings")).findOne({_id:"recaptcha"});
 return row?.enabled===true;
}

export async function recaptchaPublicSettings(){
 return {enabled:await recaptchaIsEnabled(),siteKey:RECAPTCHA_SITE_KEY};
}

export async function verifyRecaptchaToken(token:string,headers?:Headers):Promise<boolean>{
 const enabled=await recaptchaIsEnabled();
 if(!enabled)return true;
 const secret=String(process.env.RECAPTCHA_SECRET_KEY||"").trim();
 if(!secret||!token)return false;
 try{
  const body=new URLSearchParams({secret,response:token});
  const response=await fetch("https://www.google.com/recaptcha/api/siteverify",{
   method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body,cache:"no-store",
   signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)return false;
  const result=await response.json() as {success?:boolean;hostname?:string};
  if(result.success!==true)return false;
  const hostname=String(result.hostname||"").toLowerCase();
  const allowed=hostname==="numelixa.com"||hostname.endsWith(".numelixa.com")||hostname.endsWith(".vercel.app")||hostname==="localhost";
  return allowed;
 }catch(error){
  console.error("[RECAPTCHA VERIFY]",error instanceof Error?error.message:"verification unavailable");
  return false;
 }
}

export async function recaptchaFailureResponse(headers?:Headers){
 const enabled=await recaptchaIsEnabled();
 if(!enabled)return null;
 return {ok:false,error:"Please complete the security check and try again.",code:"RECAPTCHA_REQUIRED"};
}
