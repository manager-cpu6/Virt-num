import {NextResponse} from "next/server";
import {getGuestAccessSettings} from "@/lib/guest-access";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){try{const s=await getGuestAccessSettings();return NextResponse.json({ok:true,enabled:s.enabled},{headers:{"Cache-Control":"no-store"}})}catch{return NextResponse.json({ok:false,enabled:false},{status:503,headers:{"Cache-Control":"no-store"}})}}
