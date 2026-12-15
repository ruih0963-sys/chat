// Compare a restored conversation against the authenticated backup before auto-enrollment.
// Order is irrelevant, but every message identity and payload must match.
export function sameMessageBaseline(local,remote,normalize){
 if(!Array.isArray(local)||!Array.isArray(remote)||local.length!==remote.length)return false;
 try{
  const fingerprints=rows=>rows.map(m=>JSON.stringify(normalize(m))).sort();
  const a=fingerprints(local),b=fingerprints(remote);
  return a.every((v,i)=>v===b[i]);
 }catch(_){return false;}
}
export function acheronBaseline(m){
 if(!m||m.id==null||!Number.isFinite(new Date(m.timestamp).getTime()))throw Error('Invalid baseline message');
 return [String(m.id),String(m.sender||''),new Date(m.timestamp).getTime(),m.type||'normal',m.text||'',m.image||null,!!m.isSticker,m.voice||null,m.replyTo||null,!!m.favorited];
}
export function ashveilBaseline(m){
 if(!m||!Number.isSafeInteger(m.id)||!Number.isSafeInteger(m.created_at))throw Error('Invalid baseline message');
 return [m.id,m.created_at,m.sender,m.content_type,m.text??null,m.asset_path??null,m.duration??null,m.quote_id??null,m.quote_text||'',m.quote_image||'',Number(m.recalled||0)];
}

const validSid=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(s);
// Metadata only; no re-keying, deleting or copying an existing local session.
export function acheronCanonicalScope(payload){
 const sid=payload.sessionId,m=payload.amoretSyncScope;
 if(!validSid(sid))return null;
 if(m===undefined)return sid;
 return m?.version===1&&m.localSessionId===sid&&validSid(m.conversation)?m.conversation:null;
}
// A missing prefix/suffix is not a different conversation. Require unchanged
// shared message IDs and contents; never match on a role name alone.
export function compatibleAcheronHistory(local,remote,sameSession=false){
 if(sameMessageBaseline(local,remote,acheronBaseline))return true;
 if(!Array.isArray(local)||!Array.isArray(remote)||!local.length||!remote.length)return false;
 try{
  const index=new Map(),seen=new Set();
  for(const m of remote){const key=String(m.id);if(index.has(key))return false;index.set(key,JSON.stringify(acheronBaseline(m).slice(0,-1)));}
  let common=0;
  for(const m of local){const key=String(m.id);if(seen.has(key))return false;seen.add(key);
    if(index.has(key)){if(index.get(key)!==JSON.stringify(acheronBaseline(m).slice(0,-1)))return false;common++;}
  }
  return common>=(sameSession?1:2);
 }catch(_){return false;}
}
export function matchAcheronLegacy({payload,plan,localId,localMessages,localSettings,localSessions,remoteSettings}){
 const conversation=acheronCanonicalScope(payload);
 if(!conversation||!validSid(localId)||!compatibleAcheronHistory(localMessages,plan.entries.find(([k])=>k===payload.appPrefix+plan.sid+'_chatMessages')?.[1],localId===plan.sid))return null;
 if(localId!==plan.sid){
   // Only a unique established conversation with identical nonempty history,
   // identical role names, and intact original message IDs may be aliased.
   if(!localMessages.length||localSessions.length!==1||localSessions[0]?.id!==localId||
      !remoteSettings||typeof remoteSettings.partnerName!=='string'||!remoteSettings.partnerName||
      localSettings.partnerName!==remoteSettings.partnerName||localSettings.myName!==remoteSettings.myName)return null;
 }
 return {conversation,localSessionId:localId};
}


// Count only exact, unchanged plain-text identities. The caller verifies the
// encrypted event and counts distinct source IDs within a single peer scope.
export function peerAnchors(index,event){
 const m=index.get(event.sourceId);
 return !!m&&!event.extra&&!event.quote&&!m.replyTo&&!m.image&&!m.voice&&
   (m.type||'normal')==='normal'&&event.text.trim().length>0&&
   m.sender===event.sender&&m.text===event.text&&new Date(m.timestamp).getTime()===event.time&&
   (!m._amoretSyncOrigin||m._amoretSyncOrigin===event.messageId);
}
