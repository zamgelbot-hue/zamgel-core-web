// Private operator only. Do not import from a browser bundle.
import {createHash} from "node:crypto";
import {isUuid,parseProvisionReceipt} from "../src/core/bridge-provision-contract.mjs";
const TEST_URL="https://tifjyjbquigksgvlqqak.supabase.co";
function privateHeaders(key){
 if(typeof key!=="string"||key.length>4096||/\s/.test(key))throw Error("Private Core API key required");
 if(/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return {apikey:key};
 try{const parts=key.split(".");if(parts.length!==3)throw Error();const claims=JSON.parse(Buffer.from(parts[1],"base64url").toString("utf8"));if(claims.role!=="service_role"||(claims.ref&&claims.ref!=="tifjyjbquigksgvlqqak"))throw Error();return {apikey:key,Authorization:"Bearer "+key};}catch{throw Error("Private Core API key required");}
}
export async function finalizePilotProvision(env,fetcher=fetch){
 if(env.ZC_PROVISION_CONFIRM!=="TEST_ONLY"||env.ZC_PROVISION_TARGET_READY!=="YES"||env.ZC_PROVISION_CORE_URL!==TEST_URL)throw Error("Explicit test target and operator confirmation required");
 const ids={portal_id:env.ZC_PROVISION_PORTAL_ID,request_id:env.ZC_PROVISION_REQUEST_ID,workspace_id:env.ZC_PROVISION_WORKSPACE_ID};
 if(!Object.values(ids).every(isUuid))throw Error("Invalid installation identifiers");
 for(const k of Object.keys(ids))ids[k]=ids[k].toLowerCase();
 if(typeof env.ZCF_CORE_SECRET!=="string"||!/^[0-9a-f]{64}$/.test(env.ZCF_CORE_SECRET))throw Error("New 32-byte secret required from private storage");
 const headers=privateHeaders(env.ZC_CORE_SERVICE_ROLE_KEY),digest=createHash("sha256").update(env.ZCF_CORE_SECRET,"utf8").digest("hex");
 let res;try{res=await fetcher(TEST_URL+"/rest/v1/rpc/zc_bridge_provision_finalize",{method:"POST",headers:{...headers,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({p_portal:ids.portal_id,p_request:ids.request_id,p_workspace:ids.workspace_id,p_digest:digest}),redirect:"error",signal:AbortSignal.timeout(15000)});}catch{throw Error("Transport not confirmed; preserve same request and secret for exact retry");}
 if(!res.ok)throw Error("Core did not confirm activation");
 let data;try{data=await res.json();}catch{throw Error("Invalid Core response");}
 const receipt=parseProvisionReceipt(data,ids);if(!receipt)throw Error("Core did not confirm requested activation");return receipt;
}
