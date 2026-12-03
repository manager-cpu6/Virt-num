import {NextResponse} from "next/server";
import {recaptchaPublicSettings} from "@/lib/recaptcha";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){
 try{return NextResponse.json({ok:true,...await recaptchaPublicSettings()},{headers:{"Cache-Control":"no-store"}})}
 catch{return NextResponse.json({ok:false,enabled:false,siteKey:"",provider:"cloudflare-turnstile"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
