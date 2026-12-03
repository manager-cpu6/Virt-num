import {NextResponse} from "next/server";
import {getUser,tokenHash} from "@/lib/auth";
import {collection} from "@/lib/mongo";
export const runtime="nodejs";export const dynamic="force-dynamic";

export async function GET(req:Request){
 try{
  const url=new URL(req.url),orderId=url.searchParams.get("orderId")||"";
  if(!orderId)return NextResponse.json({ok:false,error:"Payment order is required."},{status:400});
  const token=String(req.headers.get("x-ethiopia-checkout-token")||"");
  const payments=await collection<any>("payments");
  let order:any=null;
  // Browser checkout keeps using its isolated, order-scoped checkout token.
  if(/^[A-Za-z0-9_-]{40,}$/.test(token)){
   order=await payments.findOne({orderId,provider:"ebirr_manual",checkoutTokenHash:tokenHash(token)});
  }else{
   // Native app requests use its normal bearer session; restrict lookup to
   // the authenticated owner's order so no other user's payment is exposed.
   const user=await getUser();
   if(!user)return NextResponse.json({ok:false,error:"Please sign in again."},{status:401});
   order=await payments.findOne({orderId,provider:"ebirr_manual",userId:String(user.id)});
  }
  if(!order)return NextResponse.json({ok:false,error:"Order not found."},{status:404});
  return NextResponse.json({ok:true,status:order.status,credited:order.credited===true,verification:order.smsLastCheck||null,smsMatched:order.smsMatched===true},{headers:{"Cache-Control":"no-store"}});
 }catch(e){
  console.error("[ETHIOPIA PAYMENT STATUS]",e);
  return NextResponse.json({ok:false,error:"Unable to check payment status."},{status:500});
 }
}
