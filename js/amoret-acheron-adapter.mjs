import {makeTextEvent,verifyTextEvent,safeImage} from './amoret-text-sync.mjs';
const SITE='acheron';
function extraOf(m){return m.image?{type:m.isSticker?'sticker':'image',asset:m.image}:undefined;}
function isPlain(m) {
  return m && m.type==='normal' && (!m.image||safeImage(m.image)) && (!m.isSticker||safeImage(m.image)) && !m.replyTo &&
    typeof m.sender==='string' && m.sender.length>0 && m.sender.length<=300 &&
    typeof m.text==='string' && (m.text.trim()||safeImage(m.image)) && m.text.length<=(m.image?20000:200000) &&
    !/[<>]/.test(m.text) && Number.isFinite(Number(m.id)) &&
    Number.isSafeInteger(new Date(m.timestamp).getTime()) && new Date(m.timestamp).getTime()>=0;
}
function localKey(s,m) {return JSON.stringify([s,String(m.id),new Date(m.timestamp).getTime(),m.sender]);}
function same(m,p) {
  return isPlain(m) && String(m.id)===p.sourceId &&
    new Date(m.timestamp).getTime()===p.time && m.sender===p.sender && m.text===p.text && JSON.stringify(extraOf(m)??null)===JSON.stringify(p.extra??null);
}
// Pilot is explicitly bound to one already-restored conversation. A switch is a hard stop.
export function createAcheronTextAdapter({sessionId,getActive,persist,render=()=>{}}) {
  const conversation=String(sessionId);
  if(!conversation || conversation.length>300)throw Error('Invalid session');
  function active() {
    const a=getActive();
    if(!a || String(a.sessionId)!==conversation || !Array.isArray(a.messages) || !a.ready)
      throw Error('Selected Acheron conversation is not ready');
    return a.messages;
  }
  async function snapshot() {
    const rows=active().filter(isPlain).map(m=>({...m}));
    const result=[];
    for(const m of rows){
      result.push({localKey:localKey(conversation,m),remote:!!m._amoretSyncOrigin,
        event:await makeTextEvent({site:SITE,conversation,sender:m.sender,text:m.text,
          time:new Date(m.timestamp).getTime(),sourceId:String(m.id),extra:extraOf(m)})});
    }
    active();
    return result;
  }
  async function apply(event) {
    await verifyTextEvent(SITE,event);
    if(event.conversation!==conversation || /[<>]/.test(event.text) ||
       (event.extra&&!['image','sticker'].includes(event.extra.type)) || !Number.isFinite(Number(event.sourceId)))throw Error('Unsupported or different conversation');
    const list=active();
    let m=list.find(x=>x._amoretSyncOrigin===event.messageId);
    if(!m)m=list.find(x=>same(x,event));
    let inserted=false;
    if(!m) {
      let id=Number(event.sourceId);
      while(list.some(x=>String(x.id)===String(id)))id=Date.now()+Math.random();
      m={id,sender:event.sender,text:event.text,timestamp:new Date(event.time),
        type:'normal',status:event.sender==='user'?'sent':'received',
        favorited:false,_amoretSyncOrigin:event.messageId};
      if(event.extra){m.image=event.extra.asset;m.isSticker=event.extra.type==='sticker';}
      list.push(m);
      list.sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
      inserted=true;
    } else if(m._amoretSyncOrigin && m._amoretSyncOrigin!==event.messageId) {
      throw Error('Local message identity conflict');
    } else m._amoretSyncOrigin=event.messageId;
    await persist(conversation,list); // not the send/reply path
    try{if(active()===list)render();}catch(e){console.warn('[amoret sync render]',e);}
    return {localKey:localKey(conversation,m),inserted};
  }
  return Object.freeze({snapshot,apply});
}
