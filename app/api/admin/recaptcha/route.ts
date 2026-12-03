import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/auth";
import {collection} from "@/lib/mongo";
import {RECAPTCHA_SITE_KEY} from "@/lib/recaptcha";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){
 try{
  await requireAdmin();
  const row=await (await collection<any>("settings")).findOne({_id:"recaptcha"});
  const secretConfigured=Boolean(String(process.env.RECAPTCHA_SECRET_KEY||"").trim());
  return NextResponse.json({ok:true,enabled:row?.enabled===true,configured:secretConfigured,siteKey:RECAPTCHA_SITE_KEY});
 }catch{return NextResponse.json({ok:false,error:"Unauthorized"},{status:401})}
}
export async function POST(req:Request){
 try{
  await requireAdmin();
  const body=await req.json().catch(()=>({}));
  if(typeof body.enabled!=="boolean")return NextResponse.json({ok:false,error:"Choose whether reCAPTCHA should be enabled."},{status:400});
  const secretConfigured=Boolean(String(process.env.RECAPTCHA_SECRET_KEY||"").trim());
  if(body.enabled&&!secretConfigured)return NextResponse.json({ok:false,error:"Add RECAPTCHA_SECRET_KEY to the Vercel Production environment and redeploy before enabling reCAPTCHA."},{status:409});
  await (await collection<any>("settings")).updateOne({_id:"recaptcha"},{$set:{enabled:body.enabled,updatedAt:new Date()}},{upsert:true});
  return NextResponse.json({ok:true,enabled:body.enabled,configured:secretConfigured});
 }catch{return NextResponse.json({ok:false,error:"Unable to update reCAPTCHA settings."},{status:500})}
}
