// Cloudflare Turnstile is temporarily disabled to restore reliable access to all
// Numelixa authentication paths. Re-enable only after the widget and secret are
// verified together in Production.
export const TURNSTILE_SITE_KEY="";
export async function recaptchaIsEnabled():Promise<boolean>{return false;}
export async function recaptchaPublicSettings(){
 return {enabled:false,siteKey:"",provider:"disabled"};
}
export async function verifyRecaptchaToken(_token:string,_headers?:Headers):Promise<boolean>{
 return true;
}
export async function recaptchaFailureResponse(){return null;}
