import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/auth";
import {collection} from "@/lib/mongo";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(){
  try{
    await requireAdmin();
    const settings=await collection<any>("settings");
    const row=await settings.findOne({_id:"face_id"});
    return NextResponse.json({ok:true,enabled:row?.enabled===true,engineConfigured:false});
  }catch{
    return NextResponse.json({ok:false,error:"Unauthorized"},{status:401});
  }
}

export async function POST(req:Request){
  try{
    await requireAdmin();
    const body=await req.json().catch(()=>({}));
    if(typeof body.enabled!=="boolean"){
      return NextResponse.json({ok:false,error:"Choose OPEN or CLOSE."},{status:400});
    }
    const settings=await collection<any>("settings");
    await settings.updateOne(
      {_id:"face_id"},
      {$set:{enabled:body.enabled,updatedAt:new Date(),updatedBy:"admin"}},
      {upsert:true}
    );
    return NextResponse.json({
      ok:true,
      enabled:body.enabled,
      engineConfigured:false,
      message:"Face ID access gate saved. Recognition engine is not connected yet."
    });
  }catch{
    return NextResponse.json({ok:false,error:"Unable to save Face ID setting."},{status:500});
  }
}
