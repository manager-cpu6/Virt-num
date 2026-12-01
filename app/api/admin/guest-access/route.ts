import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/auth";
import {collection} from "@/lib/mongo";
import {getGuestAccessSettings,setGuestAccessSettings} from "@/lib/guest-access";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){
 try{
  await requireAdmin();
  const [settings,rows]=await Promise.all([getGuestAccessSettings(),collection<any>("users").then(c=>c.find({guestAccount:true},{projection:{password_hash:0}}).sort({guestCreatedAt:-1}).limit(500).toArray())]);
  return NextResponse.json({ok:true,settings,guests:rows.map(u=>({id:String(u._id),email:u.email||"",name:u.name||"Guest",createdAt:u.guestCreatedAt||u.createdAt||null,suspendedAt:u.suspendedAt||null,coins:Number(u.coins||0),publicId:u.publicId||""}))},{headers:{"Cache-Control":"no-store"}});
 }catch(e){return NextResponse.json({ok:false,error:e instanceof Error&&e.message==="ADMIN_REQUIRED"?"Unauthorized":"Unable to load guest access settings."},{status:401})}
}
export async function POST(req:Request){
 try{
  await requireAdmin();
  const b=await req.json().catch(()=>({}));
  const emailPrefix=String(b.emailPrefix||"guest").trim().toLowerCase();
  if(!/^[a-z0-9][a-z0-9._-]{0,19}$/.test(emailPrefix))return NextResponse.json({ok:false,error:"Email prefix must use 1–20 letters, numbers, dots, underscores or hyphens."},{status:400});
  const guestName=String(b.guestName||"Numelixa Guest").trim();
  if(guestName.length<2||guestName.length>40)return NextResponse.json({ok:false,error:"Guest display name must be 2–40 characters."},{status:400});
  const settings=await setGuestAccessSettings({enabled:b.enabled===true,emailPrefix,emailDomain:b.emailDomain==="tavort.com"?"tavort.com":"numelixa.com",guestName});
  return NextResponse.json({ok:true,settings});
 }catch(e){return NextResponse.json({ok:false,error:e instanceof Error?e.message:"Unable to save guest access settings."},{status:401})}
}
