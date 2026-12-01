import {collection} from "@/lib/mongo";
export type GuestAccessSettings={enabled:boolean;emailPrefix:string;emailDomain:"numelixa.com"|"tavort.com";guestName:string};
const defaults:GuestAccessSettings={enabled:false,emailPrefix:"guest",emailDomain:"numelixa.com",guestName:"Numelixa Guest"};
export async function getGuestAccessSettings():Promise<GuestAccessSettings>{
 const s=await (await collection<any>("settings")).findOne({_id:"guest_access"});
 return {enabled:s?.enabled===true,emailPrefix:String(s?.emailPrefix||defaults.emailPrefix).toLowerCase().replace(/[^a-z0-9._-]/g,"").slice(0,20)||defaults.emailPrefix,emailDomain:s?.emailDomain==="tavort.com"?"tavort.com":"numelixa.com",guestName:String(s?.guestName||defaults.guestName).trim().slice(0,40)||defaults.guestName};
}
export async function setGuestAccessSettings(input:GuestAccessSettings){
 const value={_id:"guest_access",enabled:Boolean(input.enabled),emailPrefix:String(input.emailPrefix||"guest").toLowerCase().replace(/[^a-z0-9._-]/g,"").slice(0,20)||"guest",emailDomain:input.emailDomain==="tavort.com"?"tavort.com":"numelixa.com",guestName:String(input.guestName||"Numelixa Guest").trim().slice(0,40)||"Numelixa Guest",updatedAt:new Date()};
 await (await collection<any>("settings")).replaceOne({_id:"guest_access"},value,{upsert:true});
 return getGuestAccessSettings();
}
