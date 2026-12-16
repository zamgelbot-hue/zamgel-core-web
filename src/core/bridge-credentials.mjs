// Server-only credential verification. No database or HTTP transport in this layer.
import {randomBytes, createHash, timingSafeEqual} from 'node:crypto';
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const KEY=/^[a-f0-9]{64}$/;
const DIGEST=/^[a-f0-9]{64}$/;
const digest = value => createHash('sha256').update(value,'utf8').digest('hex');
export function issueBridgeCredential(portalId){
 if(typeof portalId!=='string'||!ID.test(portalId)) throw new TypeError('Invalid portal');
 const secret=randomBytes(32).toString('hex');
 return Object.freeze({token:'zc_test.'+portalId+'.'+secret,record:Object.freeze({portalId,secretDigest:digest(secret),revoked:false,isTest:true})});
}
export function parseBridgeAuthorization(header){
 if(typeof header!=='string'||header.length>128) return null;
 const match=/^Bearer zc_test\.([0-9a-f-]{36})\.([a-f0-9]{64})$/.exec(header);
 if(!match||!ID.test(match[1])||!KEY.test(match[2])) return null;
 return {portalId:match[1],secret:match[2]};
}
export function verifyBridgeCredential(header,record,now=Date.now()){
 const parsed=parseBridgeAuthorization(header);
 if(!parsed||!record||record.isTest!==true||record.revoked!==false||record.portalId!==parsed.portalId||typeof record.secretDigest!=='string'||!DIGEST.test(record.secretDigest)||!Number.isSafeInteger(now)||now<0) return null;
 if(record.expiresAt!==undefined&&record.expiresAt!==null&&(!Number.isSafeInteger(record.expiresAt)||record.expiresAt<=now)) return null;
 const actual=Buffer.from(digest(parsed.secret),'hex');
 const expected=Buffer.from(record.secretDigest,'hex');
 return timingSafeEqual(actual,expected)?Object.freeze({portalId:record.portalId,isTest:true}):null;
}
