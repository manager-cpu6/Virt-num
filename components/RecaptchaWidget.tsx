"use client";
import {useEffect} from "react";
type Props={onChange:(enabled:boolean,token:string)=>void;resetKey?:number};
// Deliberately hidden while Turnstile is disabled, so it cannot block sign-in,
// admin access, registration, or phone authentication.
export default function RecaptchaWidget({onChange}:Props){
 useEffect(()=>{onChange(false,"");},[onChange]);
 return null;
}
