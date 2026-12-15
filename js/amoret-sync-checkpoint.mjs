// Authenticated snapshot checkpoint. No credentials or device-specific reply jobs.
import {acheronBaseline,sameMessageBaseline} from './amoret-auto-enroll.mjs';
const HEX=/^[a-f0-9]{64}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const sid=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(s);
function dict(o,check){return plain(o)&&Object.entries(o).every(([k,v])=>k.length<=600&&check(k,v));}
export function validateCheckpoint(cp,{userId,site='acheron',localSessionId,conversation}){
 if(!plain(cp)||cp.version!==1||cp.site!==site||cp.userId!==userId||!UUID.test(userId)||cp.localSessionId!==localSessionId||cp.conversation!==conversation||!sid(localSessionId)||!sid(conversation))throw Error('Checkpoint identity mismatch');
 const j=cp.journal;
 const localKey=k=>{try{const a=JSON.parse(k);return Array.isArray(a)&&a.length===4&&a[0]===conversation&&typeof a[1]==='string'&&a[1].length<=100&&Number.isFinite(Number(a[1]))&&Number(a[1])>0&&Number.isSafeInteger(a[2])&&a[2]>=0&&typeof a[3]==='string'&&a[3].length>0&&a[3].length<=300&&!/[<>]/.test(a[3]);}catch(_){return false;}};
 if(!plain(j)||j.version!==1||!Number.isSafeInteger(j.cursor)||j.cursor<0||
    !dict(j.seen,(k,v)=>localKey(k)&&v===true)||
    !dict(j.historyPublished||{},(k,v)=>localKey(k)&&v===true)||
    (j.historyRepairV1!==undefined&&typeof j.historyRepairV1!=='boolean')||
    !dict(j.identities||{},(k,v)=>localKey(k)&&HEX.test(v))||
    !dict(j.seenCards||{},(k,v)=>HEX.test(k)&&v===true)||
    !dict(j.tombstones||{},(k,v)=>HEX.test(k)&&['delete','recall'].includes(v))||
    !dict(j.cardTombstones||{},(k,v)=>HEX.test(k)&&v===true)||
    !dict(j.profile||{},(k,v)=>HEX.test(v))||
    !Array.isArray(j.outbox)||j.outbox.length>10000||
    !j.outbox.every(r=>plain(r)&&r.site===site&&UUID.test(r.event_id)&&typeof r.envelope==='string'&&r.envelope.length>=40&&r.envelope.length<=1500000)||
    new Set(j.outbox.map(r=>r.event_id)).size!==j.outbox.length)throw Error('Invalid checkpoint journal');

 return {version:1,site,userId,localSessionId,conversation,
 journal:{version:1,cursor:j.cursor,historyRepairV1:!!j.historyRepairV1,historyPublished:j.historyPublished||{},seen:j.seen,identities:j.identities||{},seenCards:j.seenCards||{},tombstones:j.tombstones||{},cardTombstones:j.cardTombstones||{},profile:j.profile||{},outbox:j.outbox.map(({event_id,site,envelope})=>({event_id,site,envelope})),conflicts:Number.isSafeInteger(j.conflicts)&&j.conflicts>=0?j.conflicts:0}};
}
export function checkpointBaseline(local,remote,cp){
 try{
 const normalized=m=>[...acheronBaseline(m),m._amoretSyncOrigin??null,!!m._amoretRecalled];
 if(!sameMessageBaseline(local,remote,normalized))return false;
 const ids=new Set(),origins=new Set();
 for(const m of local){
  if(ids.has(String(m.id)))return false;ids.add(String(m.id));
  const marker=m._amoretSyncOrigin;
  if(marker!=null){
   if(!HEX.test(marker)||origins.has(marker))return false;
   origins.add(marker);
   const key=JSON.stringify([cp.conversation,String(m.id),new Date(m.timestamp).getTime(),m.sender]);
   if(cp.journal.identities[key]&&cp.journal.identities[key]!==marker)return false;
  }
 }
 return true;
 }catch(_){return false;}
}
