// Preview only: store access token, not password, refresh token, role or profile.
// This storage is not an authorization boundary: restoration verifies with Auth and RLS.
export const MAX_SESSION_MS=60*60*1000;
export const ADMIN_SESSION_KEY="zc:preview:admin:session:v1";
export const CLIENT_SESSION_KEY="zc:preview:client:session:v1";
export function expiryFromAuth(expiresIn,now=Date.now()){
 if(!Number.isFinite(expiresIn)||expiresIn<=0)throw Error("Invalid session lifetime");
 return now+Math.min(expiresIn*1000,MAX_SESSION_MS);
}
export function clearSession(storage,key){try{storage?.removeItem(key);}catch{}}
export function readSession(storage,key,now=Date.now()){
 try{const raw=storage?.getItem(key);if(!raw)return null;const x=JSON.parse(raw);
 if(typeof x?.token!=="string"||!x.token||x.token.length>16384||!Number.isFinite(x.expires)||x.expires<=now||x.expires>now+MAX_SESSION_MS){clearSession(storage,key);return null;}
 return {token:x.token,expires:x.expires};
 }catch{clearSession(storage,key);return null;}
}
export function writeSession(storage,key,session){try{storage?.setItem(key,JSON.stringify({token:session.token,expires:session.expires}));}catch{}}
export function tabStorage(){try{return window.sessionStorage;}catch{return null;}}
