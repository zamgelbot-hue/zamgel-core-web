import {handleBridgeHttp} from '../../src/core/bridge-http.mjs';
export default async function handler(req,res){
 const result=await handleBridgeHttp(req);
 for(const [key,value] of Object.entries(result.headers))res.setHeader(key,value);
 return res.status(result.status).json(result.body);
}
