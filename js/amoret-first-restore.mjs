// First-login recovery is deliberately fail-closed. Never import into an existing device.
export async function recoverFirstLogin({eligible,loadLatest,validate,restore,alreadyDone,markDone}){
 if(await alreadyDone())return {state:'done'};
 const before=await eligible();
 if(!before)return {state:'existing-local-data'};
 const candidate=await loadLatest();
 if(!candidate)return {state:'no-backup'};
 if(!await validate(candidate.payload))throw Error('Cloud backup validation failed');
 const after=await eligible();
 if(!after||after!==before)return {state:'local-changed'};
 const result=await restore(candidate.payload,before);
 if(!result?.ok)throw Error('Restore not confirmed');
 await markDone(candidate.name);
 return {state:'restored',name:candidate.name};
}

const SESSION_FIELDS=['chatMessages','chatSettings','customReplies','customReplyGroups','partnerPersonas','partnerAvatar','myAvatar','customPokes','customStatuses','customMottos','customIntros','customPeriodCare','anniversaries','stickerLibrary','myStickerLibrary','myStickerGroups','customPokeGroups','customStatusGroups','backgroundGallery','chatBackground','showPartnerNameInChat'];
export function planAcheronRestore(payload,prefix,inflate){
 if(payload?.type!=='chatapp-backup-v4'||payload.formatVersion!==4||payload.appPrefix!==prefix||!payload.localforage||typeof payload.localforage!=='object')throw Error('Unsupported backup');
 const sid=payload.sessionId;
 if(typeof sid!=='string'||! /^[a-zA-Z0-9_-]{1,100}$/.test(sid))throw Error('Invalid backup session');
 const source=payload.localforage;
 const list=source[prefix+'sessionList'];
 if(!Array.isArray(list)||list.filter(x=>x?.id===sid).length!==1)throw Error('Backup session not found');
 const descriptor=inflate(list.find(x=>x.id===sid),payload.mediaStore||{});
 const entries=[];
 for(const field of SESSION_FIELDS){
   const k=prefix+sid+'_'+field;
   if(Object.hasOwn(source,k))entries.push([k,inflate(source[k],payload.mediaStore||{})]);
 }
 const msgs=entries.find(([k])=>k===prefix+sid+'_chatMessages')?.[1];
 if(!Array.isArray(msgs))throw Error('Backup lacks chat history');
 return {sid,descriptor,entries};
}
export async function restoreNewAcheronSession({plan,prefix,storage,eligible,guard}){
 if(!guard||await eligible()!==guard)throw Error('Local data changed');
 const listKey=prefix+'sessionList',original=await storage.getItem(listKey);
 if(!Array.isArray(original)||original.some(s=>s.id===plan.sid))throw Error('Session already exists');
 for(const [k] of plan.entries)if(await storage.getItem(k)!=null)throw Error('Existing session key');
 if(await eligible()!==guard)throw Error('Local data changed');
 const written=[];
 try{
   for(const [key,value] of plan.entries){
     if(await storage.getItem(key)!=null)throw Error('Existing session key');
     await storage.setItem(key,value);written.push(key);
   }
   const latest=await storage.getItem(listKey);
   if(JSON.stringify(latest)!==JSON.stringify(original))throw Error('Session list changed');
   await storage.setItem(listKey,[...original,plan.descriptor]);
   return {ok:true,sid:plan.sid};
 }catch(e){
   for(const key of written.reverse())await storage.removeItem(key);
   throw e;
 }
}
