import {NextResponse} from "next/server";
import {recaptchaPublicSettings} from "@/lib/recaptcha";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){
 const settings=await recaptchaPublicSettings();
 return NextResponse.json({ok:true,...settings},{headers:{"Cache-Control":"no-store"}});
}
