import {NextResponse} from "next/server";
import crypto from "crypto";
import {collection,mongoId} from "@/lib/mongo";
import {createSession,createMobileSession,requestMeta} from "@/lib/auth";
import {claimDeviceTokenForUser} from "@/lib/notifications";
import {ensureApiKey} from "@/lib/api-key";
import {getGuestAccessSettings} from "@/lib/guest-access";
import {systemControlMessage} from "@/lib/system-controls";
import {verifyRecaptchaToken} from "@/lib/recaptcha";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function POST(req:Request){
 try{
  const paused=await systemControlMessage("stopNewUsers");
  if(paused)return NextResponse.json({ok:false,error:paused},{status:503});
  const settings=await getGuestAccessSettings();
  const body=await req.json().catch(()=>({}));
  if(!(await verifyRecaptchaToken(String(body.recaptchaToken||""),req.headers)))return NextResponse.json({ok:false,error:"Please complete the security check and try again.",code:"RECAPTCHA_REQUIRED"},{status:403});
  if(!settings.enabled)return NextResponse.json({ok:false,error:"Guest access is currently unavailable."},{status:403});
  const ip=String(req.headers.get("x-forwarded-for")||"").split(",")[0].trim().slice(0,80)||"unknown";
  const attempts=await collection<any>("guestAccessAttempts"),now=new Date(),windowStart=new Date(now.getTime()-10*60*1000);
  await attempts.deleteMany({createdAt:{$lt:windowStart}});
  const recent=await attempts.countDocuments({ip,createdAt:{$gte:windowStart}});
  if(recent>=5)return NextResponse.json({ok:false,error:"Too many guest attempts. Please try again in a few minutes."},{status:429});
  await attempts.insertOne({_id:mongoId(),ip,createdAt:now});
  const users=await collection<any>("users");
  let email="",created=false;
  for(let i=0;i<12;i++){
   const token=crypto.randomBytes(4).toString("hex");
   const digits=String(1000+crypto.randomInt(0,9000));
   const local=(settings.emailPrefix+"."+token+digits).slice(0,48);
   const candidate=local+"@"+settings.emailDomain;
   try{
    const result=await users.insertOne({_id:mongoId(),email:candidate,name:settings.guestName,password_hash:null,role:"user",coins:0,verifiedAt:now,createdAt:now,guestAccount:true,guestCreatedAt:now,guestEmailDomain:settings.emailDomain});
    email=candidate;created=true;break;
   }catch(error){if((error as {code?:number})?.code===11000)continue;throw error;}
  }
  if(!created)throw new Error("Unable to create a unique guest account. Please try again.");
  const user=await users.findOne({email},{projection:{_id:1}});
  if(!user)throw new Error("Guest account could not be loaded.");
  const userId=String(user._id);
  await ensureApiKey(userId);
  await createSession(userId,requestMeta(req.headers));
  await claimDeviceTokenForUser(userId);
  const nativeClient=req.headers.get("x-numelixa-client")==="android-app";
  const accessToken=nativeClient?await createMobileSession(userId,requestMeta(req.headers)):null;
  return NextResponse.json({ok:true,email,name:settings.guestName,...(accessToken?{accessToken,user:{id:userId,email,name:settings.guestName,role:"user",guest:true}}:{})},{headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("[GUEST ACCESS]",error instanceof Error?error.message:String(error));return NextResponse.json({ok:false,error:"Unable to start a guest session. Please try again."},{status:500})}
}
