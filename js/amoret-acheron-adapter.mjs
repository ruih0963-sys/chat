import {pickFields,validField} from './amoret-sync-profile.mjs';
import {makeTextEvent,verifyTextEvent,safeImage} from './amoret-text-sync.mjs';
import {verifyMutation} from './amoret-sync-mutations.mjs';
const SITE='acheron';
function quoteOf(m){const q=m.replyTo;if(!q)return undefined;const text=String(q.text|| (q.image?'[图片]':q.voice?'[语音]':'')),sender=String(q.sender||'');if(text.length>4000||sender.length>300||/[<>]/.test(text+sender))return null;return {text,sender};}
function extraOf(m){return m.image?{type:m.isSticker?'sticker':'image',asset:m.image}:undefined;}
function isPlain(m) {
  return m && m.type==='normal' && (!m.image||safeImage(m.image)) && (!m.isSticker||safeImage(m.image)) && quoteOf(m)!==null &&
    typeof m.sender==='string' && m.sender.length>0 && m.sender.length<=300 &&
    typeof m.text==='string' && (m.text.trim()||safeImage(m.image)) && m.text.length<=(m.image?20000:200000) &&
    !/[<>]/.test(m.text) && Number.isFinite(Number(m.id)) &&
    Number.isSafeInteger(new Date(m.timestamp).getTime()) && new Date(m.timestamp).getTime()>=0;
}
function localKey(s,m) {return JSON.stringify([s,String(m.id),new Date(m.timestamp).getTime(),m.sender]);}
function same(m,p) {
  return isPlain(m) && String(m.id)===p.sourceId &&
    new Date(m.timestamp).getTime()===p.time && m.sender===p.sender && m.text===p.text && JSON.stringify(extraOf(m)??null)===JSON.stringify(p.extra??null) && JSON.stringify(quoteOf(m)??null)===JSON.stringify(p.quote??null);
}
// Pilot is explicitly bound to one already-restored conversation. A switch is a hard stop.
export function createAcheronTextAdapter({sessionId,canonicalConversation=sessionId,getActive,persist,render=()=>{},getCards,persistCards,getProfile,persistProfile,getGroups,persistGroups}) {
  const localSession=String(sessionId);
  const conversation=String(canonicalConversation);
  if(!conversation || conversation.length>300)throw Error('Invalid session');
  function active() {
    const a=getActive();
    if(!a || String(a.sessionId)!==localSession || !Array.isArray(a.messages) || !a.ready)
      throw Error('Selected Acheron conversation is not ready');
    return a.messages;
  }
  async function snapshot() {
    const rows=active().filter(isPlain).map(m=>({...m}));
    const result=[];
    for(const m of rows){
      result.push({localKey:localKey(conversation,m),remote:!!m._amoretSyncOrigin,originId:m._amoretSyncOrigin,
        event:await makeTextEvent({site:SITE,conversation,sender:m.sender,text:m.text,
          time:new Date(m.timestamp).getTime(),sourceId:String(m.id),extra:extraOf(m),quote:quoteOf(m)})});
    }
    active();
    return result;
  }
  async function validateAppend(event){
    await verifyTextEvent(SITE,event);
    if(event.conversation!==conversation || /[<>]/.test(event.text) ||
       (event.extra&&!['image','sticker'].includes(event.extra.type)) || !Number.isFinite(Number(event.sourceId)))throw Error('Unsupported or different conversation');
  }
  function append(list,event){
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
      if(event.quote)m.replyTo={id:null,text:event.quote.text,sender:event.quote.sender};
      list.push(m);
      inserted=true;
    } else if(m._amoretSyncOrigin && m._amoretSyncOrigin!==event.messageId) {
      throw Error('Local message identity conflict');
    } else m._amoretSyncOrigin=event.messageId;
    return {localKey:localKey(conversation,m),inserted};
  }
  async function apply(event){return (await applyBatch([event]))[0];}
  async function applyBatch(events){
    await Promise.all(events.map(validateAppend));
    const list=active();
    const results=events.map(event=>append(list,event));
    if(results.some(r=>r.inserted))list.sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
    await persist(localSession,list);
    try{if(active()===list)render();}catch(e){console.warn('[amoret sync render]',e);}
    return results;
  }
  async function applyMutation(event){
    await verifyMutation(SITE,event);
    if(event.conversation!==conversation)throw Error('Wrong mutation conversation');
    const list=active();
    let m=list.find(x=>x._amoretSyncOrigin===event.target);
    if(!m&&event.target===event.base.messageId)m=list.find(x=>same(x,event.base)&&!x._amoretSyncOrigin);
    if(!m)return {missing:true};
    const k=localKey(conversation,m);
    m._amoretSyncOrigin=event.target;
    if(event.op==='delete')list.splice(list.indexOf(m),1);
    else if(event.op==='favorite')m.favorited=event.value;
    else if(event.op==='edit'&&!m.image&&!m._amoretRecalled)m.text=event.value;
    else if(event.op==='recall'){
      m._amoretRecalled=true;m.type='system';m.text='一条消息已撤回';m.image=null;m.replyTo=null;
    }else return {missing:true};
    await persist(localSession,list);
    try{if(active()===list)render();}catch(e){console.warn('[amoret mutation render]',e);}
    return {localKey:k};
  }
  async function snapshotCards(){
    active();if(!getCards)return [];
    return [...new Set(getCards().filter(x=>typeof x==='string'&&x.trim()&&x.length<=20000&&!/[<>]/.test(x)))];
  }
  async function applyCard(text){
    active();if(!getCards||!persistCards)throw Error('Library adapter not configured');
    const cards=getCards();
    if(!cards.includes(text))cards.push(text);
    await persistCards(localSession,cards);
  }
  async function validateCardChange(text,replacement){
    active();const cards=getCards();
    if(cards.filter(t=>t===text).length!==1||(replacement!==null&&cards.includes(replacement)))throw Error('Ambiguous library card');
  }
  async function applyCardChange(text,replacement){
    active();const cards=getCards(),i=cards.indexOf(text);
    if(i>=0){
      await validateCardChange(text,replacement);
      if(replacement===null)cards.splice(i,1);else cards[i]=replacement;
      if(getGroups&&persistGroups){
        const groups=getGroups();
        for(const g of groups)if(Array.isArray(g.items))g.items=g.items.flatMap(t=>t!==text?[t]:replacement===null?[]:[replacement]);
        await persistGroups(localSession,groups);
      }
    }
    await persistCards(localSession,cards);
  }
  async function snapshotProfile(){active();return pickFields(SITE,getProfile());}
  async function applyProfile(field,value){
    active();if(!validField(SITE,field,value))throw Error('Unsupported profile field');
    const profile=getProfile();profile[field]=value;await persistProfile(localSession,profile,field,value);
  }
  return Object.freeze({snapshot,apply,applyBatch,applyMutation,...(getProfile&&persistProfile?{snapshotProfile,applyProfile}:{}),...(getCards&&persistCards?{snapshotCards,applyCard,validateCardChange,applyCardChange}:{})});
}
