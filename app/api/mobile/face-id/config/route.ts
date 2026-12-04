import {NextResponse} from "next/server";
import {collection} from "@/lib/mongo";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(){
  try{
    const row=await (await collection<any>("settings")).findOne({_id:"face_id"});
    return NextResponse.json({ok:true,enabled:row?.enabled===true,available:false});
  }catch{
    return NextResponse.json({ok:false,enabled:false,available:false},{status:503});
  }
}
