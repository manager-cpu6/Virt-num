import {cookies,headers} from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import {collection,mongoId} from "./mongo";
import {authenticateApiKey} from "./api-key";

const COOKIE="numelixa_session";
const hash=(v:string)=>crypto.createHash("sha256").update(v).digest("hex");

export type SessionMeta={
  ip?:string;
  city?:string;
  country?:string;
  region?:string;
  userAgent?:string;
  device?:string;
  browser?:string;
  platform?:string;
  deviceId?:string;
};

function requestMeta(h:Headers):SessionMeta{
  const ua=String(h.get("user-agent")||"");
  const ip=String(h.get("x-forwarded-for")||h.get("x-real-ip")||"").split(",")[0].trim();
  const city=String(h.get("x-vercel-ip-city")||"").trim();
  const country=String(h.get("x-vercel-ip-country")||"").trim();
  const region=String(h.get("x-vercel-ip-country-region")||"").trim();
  const platform=String(h.get("x-numelixa-platform")||(/android/i.test(ua)?"Android":/iphone|ipad|ios/i.test(ua)?"iOS":/windows/i.test(ua)?"Windows":/mac os/i.test(ua)?"macOS":/linux/i.test(ua)?"Linux":"Other")).slice(0,40);
  const deviceId=String(h.get("x-numelixa-device-id")||"").trim().slice(0,160);
  const device=String(h.get("x-numelixa-device")||(/android/i.test(ua)?((ua.match(/Android[^;)]*/i)?.[0])||"Android device"):/iphone/i.test(ua)?"iPhone":/ipad/i.test(ua)?"iPad":/windows/i.test(ua)?"Windows PC":/mac os/i.test(ua)?"Mac":"Browser")).slice(0,160);
  const browser=/edg\//i.test(ua)?"Edge":/chrome\//i.test(ua)?"Chrome":/firefox\//i.test(ua)?"Firefox":/safari\//i.test(ua)&&!/chrome|android/i.test(ua)?"Safari":"Browser";
  return {ip,city,country,region,userAgent:ua,device,browser,platform,deviceId};
}

export async function ensureAdmin(){
 const email=(process.env.ADMIN_EMAIL||"").trim().toLowerCase(),password=process.env.ADMIN_PASSWORD||"";
 if(!email||!password||!email.includes("@"))return null;
 const users=await collection<any>("users"),existing=await users.findOne({email}),password_hash=await bcrypt.hash(password,12);
 if(!existing){const id=mongoId();await users.insertOne({_id:id,email,name:"Admin",password_hash,role:"admin",coins:0,verifiedAt:new Date(),createdAt:new Date()});return id}
 await users.updateOne({_id:existing._id},{$set:{role:"admin",password_hash,name:existing.name||"Admin"}});
 return String(existing._id);
}

export async function ensureSupportAdmin(){
 const email=(process.env.EMAIL_SUPPORT_ADMIN||"").trim().toLowerCase();
 const password=process.env.PASSWORD_SUPPORT_ADMIN||"";
 if(!email||!password||!email.includes("@")||password.length<8)return null;
 const users=await collection<any>("users");
 const existing=await users.findOne({email});
 const password_hash=await bcrypt.hash(password,12);
 if(!existing){
  const id=mongoId();
  await users.insertOne({_id:id,email,name:"Support Admin",password_hash,role:"support_admin",supportActive:true,coins:0,verifiedAt:new Date(),createdAt:new Date()});
  return id;
 }
 // Preserve the primary administrator only when both environment emails refer to the same account.
 if(existing.role==="admin"&&email===(process.env.ADMIN_EMAIL||"").trim().toLowerCase())return String(existing._id);
 await users.updateOne({_id:existing._id},{$set:{role:"support_admin",supportActive:existing.supportActive!==false,password_hash,name:existing.name||"Support Admin"}});
 return String(existing._id);
}

export async function requireSupportAccess(){
 const u=await requireUser();
 if(u.role!=="admin"&&u.role!=="support_admin"&&u.role!=="support_agent")throw new Error("SUPPORT_ACCESS_REQUIRED");
 return u;
}

export async function requireSupportManager(){
 const u=await requireUser();
 if(u.role!=="admin"&&u.role!=="support_admin")throw new Error("SUPPORT_MANAGER_REQUIRED");
 return u;
}

export async function createSession(userId:string,meta?:SessionMeta){
 const raw=crypto.randomBytes(32).toString("hex");
 const now=new Date();
 const sessions=await collection<any>("sessions");
 await sessions.insertOne({
   _id:mongoId(),
   tokenHash:hash(raw),
   userId:String(userId),
   expiresAt:new Date(now.getTime()+90*24*60*60*1000),
   createdAt:now,
   lastSeenAt:now,
   ...meta
 });
 (await cookies()).set(COOKIE,raw,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*90,...(process.env.NODE_ENV==="production"?{domain:".numelixa.com"}:{})});
}

// Native apps receive a random, opaque bearer token. Only its SHA-256 hash is stored;
// unlike a public API key, it is revocable and expires with its session.
export async function createMobileSession(userId:string,meta?:SessionMeta){
 const raw=crypto.randomBytes(32).toString("base64url");
 const now=new Date();
 await (await collection<any>("sessions")).insertOne({
  _id:mongoId(),tokenHash:hash(raw),userId:String(userId),mobile:true,
  expiresAt:new Date(now.getTime()+30*24*60*60*1000),createdAt:now,lastSeenAt:now,...meta
 });
 return raw;
}

export async function revokeMobileSession(raw:string){
 if(!raw)return false;
 const result=await (await collection<any>("sessions")).deleteOne({tokenHash:hash(raw),mobile:true});
 return result.deletedCount===1;
}

// Cookie writes are only safe in Route Handlers/Server Actions. This helper is also called by Server Components, so refresh the DB session here but leave the browser cookie unchanged.
export async function getCurrentSession(){
 const raw=(await cookies()).get(COOKIE)?.value;
 if(!raw)return null;
 const sessions=await collection<any>("sessions");
 const s=await sessions.findOne({tokenHash:hash(raw),expiresAt:{$gt:new Date()}});
 if(!s)return null;
 const now=new Date();
 await sessions.updateOne({_id:s._id},{$set:{lastSeenAt:now,expiresAt:new Date(now.getTime()+90*24*60*60*1000)}});
 
 return {...s,expiresAt:new Date(now.getTime()+90*24*60*60*1000),tokenHash:undefined};
}

async function ensureNumelixaPublicId(userId:string){
 const users=await collection<any>("users");
 for(let attempt=0;attempt<12;attempt++){
  const current=await users.findOne({_id:userId},{projection:{publicId:1}});
  if(current?.publicId&&/^\d{7}$/.test(String(current.publicId)))return String(current.publicId);
  const candidate=String(crypto.randomInt(1_000_000,10_000_000));
  try{
   const result=await users.updateOne({_id:userId,publicId:{$exists:false}},{$set:{publicId:candidate,publicIdCreatedAt:new Date()}});
   if(result.modifiedCount)return candidate;
   const latest=await users.findOne({_id:userId},{projection:{publicId:1}});
   if(latest?.publicId&&/^\d{7}$/.test(String(latest.publicId)))return String(latest.publicId);
  }catch(error){
   if((error as {code?:number})?.code!==11000)throw error;
  }
 }
 throw new Error("Unable to allocate a unique Numelixa ID.");
}
async function sessionUser(userId:string){
 const users=await collection<any>("users");
 const u=await users.findOne({_id:userId});
 if(!u||u.suspendedAt)return null;
 // Guest identities are generated by Numelixa and do not have an inbox to verify.
 // Mark legacy guest accounts verified as well as newly created ones.
 if(u.guestAccount===true&&!u.verifiedAt){
  const verifiedAt=u.guestCreatedAt||u.createdAt||new Date();
  await users.updateOne({_id:u._id,guestAccount:true,$or:[{verifiedAt:null},{verifiedAt:{$exists:false}}]},{$set:{verifiedAt}});
  u.verifiedAt=verifiedAt;
 }
 const publicId=await ensureNumelixaPublicId(String(u._id));
 return {id:String(u._id),publicId,email:u.email||null,phone:u.phone||null,phoneVerifiedAt:u.phoneVerifiedAt||null,name:u.name,avatarUrl:u.avatarUrl||u.avatarDataUrl||"",role:u.role,merchantEnabled:u.merchantEnabled===true,guestAccount:u.guestAccount===true,coins:Number(u.coins||0),verified_at:u.verifiedAt||u.phoneVerifiedAt||null,badgeVerifiedAt:u.badgeVerifiedAt||null,createdAt:u.createdAt||null};
}

export async function getUser(){
 const h=await headers(),auth=String(h.get("authorization")||"");
 if(auth.toLowerCase().startsWith("bearer ")){
  const credential=auth.slice(7).trim();
  const userId=await authenticateApiKey(credential);if(userId)return sessionUser(userId);
  // Mobile bearer tokens are opaque random values; validate against hashed session records.
  if(credential){
   const s=await (await collection<any>("sessions")).findOne({tokenHash:hash(credential),expiresAt:{$gt:new Date()}});
   if(s){
    const now=new Date();
    await (await collection<any>("sessions")).updateOne({_id:s._id},{$set:{lastSeenAt:now}});
    return sessionUser(String(s.userId));
   }
  }
 }
 const apiKey=h.get("x-api-key");
 if(apiKey){const userId=await authenticateApiKey(apiKey);if(userId)return sessionUser(userId)}
 const raw=(await cookies()).get(COOKIE)?.value;
 if(!raw)return null;
 const sessions=await collection<any>("sessions");
 const s=await sessions.findOne({tokenHash:hash(raw),expiresAt:{$gt:new Date()}});
 if(!s)return null;
 const now=new Date();
 await sessions.updateOne({_id:s._id},{$set:{lastSeenAt:now,expiresAt:new Date(now.getTime()+90*24*60*60*1000)}});
 
 return sessionUser(String(s.userId));
}

export async function requireUser(){const u=await getUser();if(!u)throw new Error("AUTH_REQUIRED");return u}
export async function requireAdmin(){await ensureAdmin();const u=await requireUser();if(u.role!=="admin")throw new Error("ADMIN_REQUIRED");return u}

export async function logout(){
 const raw=(await cookies()).get(COOKIE)?.value;
 if(raw){
  await (await collection("sessions")).deleteOne({tokenHash:hash(raw)});
  try{
   const deviceToken=String((await cookies()).get("numelixa_device_token")?.value||"").trim();
   if(deviceToken){
    await (await collection("deviceTokens")).updateOne(
     {token:deviceToken},
     {$set:{userId:null,updatedAt:new Date()}}
    );
   }
  }catch(error){console.error("[NOTIFICATION DEVICE UNLINK]",error)}
 }
 (await cookies()).set(COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0});
 (await cookies()).delete("numelixa_device_token");
}

export async function listUserSessions(userId:string){
 const raw=(await cookies()).get(COOKIE)?.value||"";
 const currentHash=raw?hash(raw):"";
 const rows=await (await collection<any>("sessions")).find({userId:String(userId),expiresAt:{$gt:new Date()}}).sort({lastSeenAt:-1}).toArray();
 return rows.map(s=>({
   id:String(s._id),
   current:Boolean(currentHash&&s.tokenHash===currentHash),
   createdAt:s.createdAt,
   lastSeenAt:s.lastSeenAt||s.createdAt,
   expiresAt:s.expiresAt,
   ip:s.ip||"",
   city:s.city||"",
   country:s.country||"",
   region:s.region||"",
   device:s.device||"Browser",
   browser:s.browser||"Browser",
   platform:s.platform||"Other",
   userAgent:s.userAgent||""
 }));
}

export async function revokeUserSession(userId:string,sessionId:string){
 const sessions=await collection<any>("sessions");
 const result=await sessions.deleteOne({_id:sessionId,userId:String(userId)});
 return result.deletedCount===1;
}

export async function revokeOtherSessions(userId:string){
 const raw=(await cookies()).get(COOKIE)?.value;
 if(!raw)return 0;
 const result=await (await collection<any>("sessions")).deleteMany({userId:String(userId),tokenHash:{$ne:hash(raw)}});
 return result.deletedCount;
}

export function passwordHash(p:string){return bcrypt.hash(p,12)}
export function passwordCheck(p:string,h:string){return bcrypt.compare(p,h)}
export function tokenHash(v:string){return hash(v)}
export {mongoId,requestMeta};
