import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/auth";
import {collection} from "@/lib/mongo";
import {TURNSTILE_SITE_KEY} from "@/lib/recaptcha";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){
 try{
  await requireAdmin();
  const row=await (await collection<any>("settings")).findOne({_id:"recaptcha"});
  const secretConfigured=Boolean(String(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY||"").trim());
  return NextResponse.json({ok:true,enabled:row?.enabled===true&&secretConfigured,configured:secretConfigured,siteKey:TURNSTILE_SITE_KEY,provider:"cloudflare-turnstile"});
 }catch{return NextResponse.json({ok:false,error:"Unauthorized"},{status:401})}
}
export async function POST(req:Request){
 try{
  await requireAdmin();
  const body=await req.json().catch(()=>({}));
  if(typeof body.enabled!=="boolean")return NextResponse.json({ok:false,error:"Choose whether Cloudflare Turnstile should be enabled."},{status:400});
  const secretConfigured=Boolean(String(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY||"").trim());
  if(body.enabled&&!secretConfigured)return NextResponse.json({ok:false,error:"Add CLOUDFLARE_TURNSTILE_SECRET_KEY to the Vercel Production environment and redeploy before enabling Turnstile."},{status:409});
  await (await collection<any>("settings")).updateOne({_id:"recaptcha"},{$set:{enabled:body.enabled,provider:"cloudflare-turnstile",updatedAt:new Date()}},{upsert:true});
  return NextResponse.json({ok:true,enabled:body.enabled,configured:secretConfigured,provider:"cloudflare-turnstile"});
 }catch{return NextResponse.json({ok:false,error:"Unable to update Cloudflare Turnstile settings."},{status:500})}
}
