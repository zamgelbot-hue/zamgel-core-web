import {test} from "node:test";
import assert from "node:assert/strict";
import handler,{validate} from "../api/preview-inquiry.js";
const body={requestId:"12345678-1234-4234-8234-123456789abc",payload:{name:"QA",business:"QA test",contact:"qa@example.invalid",details:"Test",language:"es",plan:"Web Interactiva",project:"",features:["Página web"],budget:"Aún no lo sé"}};
test("validation and whitelist",()=>{assert.deepEqual(validate(body),body);for(const payload of [{...body.payload,details:" "},{...body.payload,language:"xx"},{...body.payload,features:["wrong"]},{...body.payload,plan:"invalid"}])assert.equal(validate({...body,payload}),null);assert.equal(validate({...body,requestId:"bad"}),null);assert.equal(validate({...body,payload:{...body.payload,is_test:false}}).payload.is_test,undefined);});
test("HTTP guard, server forwarding and safe responses",async()=>{
 const keys=["VERCEL_ENV","VERCEL_GIT_COMMIT_REF","ZC_PREVIEW_INTAKE_CAPABILITY","VITE_ZC_SUPABASE_URL","VITE_ZC_SUPABASE_PUBLISHABLE_KEY","VERCEL_URL"];
 const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));const oldFetch=globalThis.fetch;let calls=0;let code="";let forwarded;
 Object.assign(process.env,{VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"core-business-center",ZC_PREVIEW_INTAKE_CAPABILITY:"a".repeat(64),VITE_ZC_SUPABASE_URL:"https://tifjyjbquigksgvlqqak.supabase.co",VITE_ZC_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_test",VERCEL_URL:"preview.example.invalid"});
 globalThis.fetch=async (url,init)=>{calls++;forwarded=JSON.parse(init.body);return new Response(JSON.stringify(code?{code,message:"private"}:body.requestId),{status:code?400:200});};
 async function run(patch={}){const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(v){this.code=v;return this;},json(v){this.body=v;return this;}};await handler({method:"POST",headers:{origin:"https://preview.example.invalid","content-type":"application/json"},body,...patch},res);return res;}
 try{assert.equal((await run({method:"GET"})).code,405);assert.equal((await run({headers:{origin:"https://evil.invalid"}})).code,403);assert.equal((await run({body:{}})).code,400);assert.equal(calls,0);const ok=await run();assert.equal(ok.code,200);assert.deepEqual(ok.body,{receipt:body.requestId});assert.equal(forwarded.capability,"a".repeat(64));assert.equal(forwarded.payload.is_test,undefined);code="P0001";assert.equal((await run()).code,429);code="23505";assert.equal((await run()).code,409);process.env.VERCEL_ENV="production";assert.equal((await run()).code,503);assert.equal(calls,3);}
 finally{globalThis.fetch=oldFetch;for(const k of keys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}}
});
