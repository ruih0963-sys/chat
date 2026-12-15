import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {createTextSyncCycle,makeTextEvent} from './amoret-text-sync.mjs';
import {createSyncTransport} from './amoret-sync-transport.mjs';
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const uid='00000000-0000-4000-8000-000000000001';
function journal(){
 let state;
 return {read:async()=>structuredClone(state),write:async x=>{state=structuredClone(x);}};
}
async function network(site){
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const rows=[];let lose=false;
 const request=async(path,options={})=>{
  const p=new URL(path,'https://example.invalid').searchParams;
  if(options.method==='POST'){
   for(const row of [options.body].flat()){
   if(!rows.some(x=>x.event_id===row.event_id&&x.site===row.site))rows.push({...row,seq:rows.length+1});
   }
   if(lose){lose=false;throw Error('offline after upload');}
   return {};
  }
  const filter=p.get('event_id');
  const ids=filter?.startsWith('in.(')?filter.slice(4,-1).split(','):filter?[filter.slice(3)]:null;
  const s=p.get('site')?.slice(3), after=Number(p.get('seq')?.slice(3)||0);
  return {json:async()=>rows.filter(r=>r.site===s&&(!ids||ids.includes(r.event_id))&&r.seq>after).slice(0,Number(p.get('limit')))};
 };
 return {rows,lose:()=>{lose=true},transport:()=>createSyncTransport({site,userId:uid,key,request})};
}
async function runTest(site,conversation,makeDevice){
 const net=await network(site);
 const a=makeDevice(),b=makeDevice();
 const ja=journal(),jb=journal();
 const ac=createTextSyncCycle({site,conversation,transport:net.transport(),adapter:a.adapter,journal:ja});
 const bc=createTextSyncCycle({site,conversation,transport:net.transport(),adapter:b.adapter,journal:jb});
 assert.deepEqual(await ac.enroll(),{baseline:1});
 assert.deepEqual(await bc.enroll(),{baseline:1});
 assert.equal(net.rows.length,0);
 a.send('手机新消息');
 b.send('电脑新消息');
 net.lose();
 await assert.rejects(ac.tick(),/offline/);
 assert.equal((await ja.read()).outbox.length,1);
 await bc.tick();
 await ac.tick();
 await bc.tick();
 assert.equal(net.rows.length,2);
 assert.deepEqual(a.texts().sort(),['手机新消息','电脑新消息','旧消息'].sort());
 assert.deepEqual(b.texts().sort(),a.texts().sort());
 await ac.tick();await bc.tick();
 assert.equal(net.rows.length,2);
 assert.equal(a.texts().length,3);
 assert.equal(b.texts().length,3);
 a.send('断网后补齐');
 await ac.tick();
 b.failNextSave();
 const old=(await jb.read()).cursor;
 await assert.rejects(bc.tick(),/flush failed/);
 assert.equal((await jb.read()).cursor,old);
 await bc.tick();
 assert.equal(b.texts().filter(x=>x==='断网后补齐').length,1);
 assert.equal(net.rows.length,3);
}
import {createAcheronTextAdapter} from './amoret-acheron-adapter.mjs';
const site='acheron',conversation='restored-session';
const makeDevice=()=>{
 let fail=false;
 const cards=['原有字卡'];const profile={partnerName:'原名',replyDelayMin:3000,partnerPersonas:[],customReplyGroups:[]};
 const messages=[{id:100,sender:'user',type:'normal',text:'旧消息',timestamp:new Date(1000)}];
 const adapter=createAcheronTextAdapter({sessionId:conversation,getActive:()=>({sessionId:conversation,messages,ready:true}),
   persist:async()=>{if(fail){fail=false;throw Error('flush failed');}},getCards:()=>cards,persistCards:async()=>{},getProfile:()=>profile,persistProfile:async()=>{}});
 let id=200;
 return {adapter,messages,cards,profile,send:text=>messages.push({id:id++,sender:'user',type:'normal',text,timestamp:new Date(2000)}),
   texts:()=>messages.map(x=>x.text),failNextSave:()=>{fail=true;}};
};
test('Acheron: two restored devices, simultaneous IDs, offline retry and durable cursor',()=>runTest(site,conversation,makeDevice));
test('Acheron: non-plain or wrong-session events must not write',async()=>{
 const d=makeDevice();
 const p=await makeTextEvent({site,conversation,sender:'user',text:'<img>',time:2000,sourceId:'999'});
 await assert.rejects(d.adapter.apply(p),/Unsupported/);
 assert.equal(d.texts().length,1);
});

test('Acheron encrypted image/sticker exchange, no echo, unsafe URLs rejected',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice();
 const cycle=d=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:journal()});
 const ac=cycle(a),bc=cycle(b);await ac.enroll();await bc.enroll();
 const asset="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=";
 a.messages.push({id:301,sender:'user',type:'normal',text:'',image:asset,timestamp:new Date(3000),isSticker:true});
 await ac.tick();await bc.tick();await bc.tick();
 const m=b.messages.find(x=>x.id===301);assert.equal(m.image,asset);assert.equal(m.isSticker,true);assert.equal(net.rows.length,1);
 await assert.rejects(makeTextEvent({site,conversation,sender:'user',text:'',time:4000,sourceId:'400',extra:{type:'image',asset:'data:image/svg+xml;base64,AAAA'}}),/Invalid/);
});

import {makeMutation} from './amoret-sync-mutations.mjs';
test('Mutations: edit, favorite, delete and terminal tombstone against old append replay',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice(),ja=journal(),jb=journal();
 const cycle=(d,j)=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:j});
 const ac=cycle(a,ja),bc=cycle(b,jb);await ac.enroll();await bc.enroll();
 a.send('原始文字');await ac.tick();await bc.tick();
 const row=(await a.adapter.snapshot()).find(x=>x.event.text==='原始文字');
 const localId=row.event.sourceId;
 await ac.mutate(localId,'edit','编辑文字');await ac.tick();await bc.tick();
 assert.ok(b.texts().includes('编辑文字'));assert.ok(!b.texts().includes('原始文字'));
 await ac.mutate(localId,'favorite',true);await ac.tick();await bc.tick();
 assert.equal(b.messages.find(m=>m.text==='编辑文字').favorited,true);
 await ac.mutate(localId,'delete',null);await ac.tick();await bc.tick();
 assert.ok(!b.texts().includes('编辑文字'));
 await net.transport().publish(await net.transport().prepare(row.event));
 await ac.tick();await bc.tick();assert.ok(!b.texts().includes('原始文字'));assert.ok(!b.texts().includes('编辑文字'));
});
test('Quote previews and additive library cards are transferred without duplicate insert',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice(),ja=journal(),jb=journal();
 const cycle=(d,j)=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:j});
 const ac=cycle(a,ja),bc=cycle(b,jb);await ac.enroll();await bc.enroll();
 a.messages.push({id:333,sender:'user',type:'normal',text:'引用回复',timestamp:new Date(3000),replyTo:{id:100,sender:'user',text:'旧消息'}});a.cards.push('新增字卡');
 await ac.tick();await bc.tick();await bc.tick();
 assert.equal(b.messages.find(m=>m.text==='引用回复').replyTo.text,'旧消息');assert.equal(b.cards.filter(x=>x==='新增字卡').length,1);
 assert.equal(net.rows.length,2);
});

import {makeProfileEvent} from './amoret-sync-profile.mjs';
test('Independent contact settings converge without overwriting unchanged fields or echoing',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice();
 const cycle=d=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:journal()});
 const ac=cycle(a),bc=cycle(b);await ac.enroll();await bc.enroll();
 a.profile.partnerName='新名字';b.profile.replyDelayMin=5000;
 await ac.tick();await bc.tick();await ac.tick();await bc.tick();
 assert.deepEqual(await a.adapter.snapshotProfile(),await b.adapter.snapshotProfile());
 assert.equal(b.profile.partnerName,'新名字');assert.equal(a.profile.replyDelayMin,5000);
 assert.equal(net.rows.length,2);
 await assert.rejects(makeProfileEvent({site,conversation,field:'apiKey',value:'secret'}),/Invalid/);
});

import {makeCardEvent} from './amoret-sync-mutations.mjs';
test('Explicit card edit/delete and replay of old addition',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice();
 const cycle=d=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:journal()});
 const ac=cycle(a),bc=cycle(b);await ac.enroll();await bc.enroll();
 a.cards.push('待编辑字卡');
 await ac.tick();await bc.tick();
 await ac.mutateCard('待编辑字卡','编辑后的字卡');await ac.tick();await bc.tick();
 assert.ok((await b.adapter.snapshotCards()).includes('编辑后的字卡'));
 assert.ok(!(await b.adapter.snapshotCards()).includes('待编辑字卡'));
 await ac.mutateCard('编辑后的字卡',null);await ac.tick();await bc.tick();
 const event=await makeCardEvent({site,conversation,text:'待编辑字卡'});
 await net.transport().publish(await net.transport().prepare(event));
 await bc.tick();assert.ok(!(await b.adapter.snapshotCards()).includes('待编辑字卡'));
 assert.ok(!(await b.adapter.snapshotCards()).includes('编辑后的字卡'));
});
test('Own-message favorite can be removed on both devices',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice();
 const cycle=d=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:journal()});
 const ac=cycle(a),bc=cycle(b);await ac.enroll();await bc.enroll();
 a.send('收藏取消测试');await ac.tick();await bc.tick();
 const row=(await a.adapter.snapshot()).find(x=>x.event.text==='收藏取消测试');
 await ac.mutate(row.event.sourceId,'favorite',true);await ac.tick();await bc.tick();
 await ac.mutate(row.event.sourceId,'favorite',false);await ac.tick();await bc.tick();
 assert.equal(b.messages.find(m=>m.text==='收藏取消测试').favorited,false);
});
test('Persona or contact memo fields sync without changing unrelated settings',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice();
 const cycle=d=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:journal()});
 const ac=cycle(a),bc=cycle(b);await ac.enroll();await bc.enroll();
 a.profile.partnerPersonas=[{name:'另一个人物',avatar:''}];a.profile.customReplyGroups=[{id:1,name:'测试分组',color:'#abcdef',disabled:false,items:['原有字卡']}];
 await ac.tick();await bc.tick();
 assert.deepEqual(b.profile.partnerPersonas,a.profile.partnerPersonas);assert.deepEqual(b.profile.customReplyGroups,a.profile.customReplyGroups);
 assert.equal(net.rows.length,2);
});

test('repair pre-enrollment histories that differ, deduplicate shared rows, preserve cloud deletes and restart progress',async()=>{
 const a=makeDevice(),b=makeDevice(),net=await network(site),ja=journal(),jb=journal();
 a.send('仅电脑已有');b.send('仅手机已有');
 const oldA=createTextSyncCycle({site,conversation,transport:net.transport(),adapter:a.adapter,journal:ja});
 const oldB=createTextSyncCycle({site,conversation,transport:net.transport(),adapter:b.adapter,journal:jb});
 await oldA.enroll();await oldB.enroll();
 assert.equal(net.rows.length,0);
 const repair=(d,j)=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:j,repairHistory:true});
 const ac=repair(a,ja),bc=repair(b,jb);
 net.lose();await assert.rejects(ac.tick(),/offline/);
 assert.ok((await ja.read()).outbox.length>0);
 await ac.tick();await bc.tick();await ac.tick();await bc.tick();
 const expected=['旧消息','仅电脑已有','仅手机已有'].sort();
 assert.deepEqual(a.texts().sort(),expected);assert.deepEqual(b.texts().sort(),expected);
 assert.equal((await ja.read()).historyRepairV1,true);assert.equal((await jb.read()).historyRepairV1,true);
 const row=(await a.adapter.snapshot()).find(x=>x.event.text==='仅电脑已有');
 await ac.mutate(row.localSourceId??row.event.sourceId,'delete',null);
 await ac.tick();await bc.tick();
 assert.ok(!b.texts().includes('仅电脑已有'));
 const count=net.rows.length;await repair(a,ja).tick();await repair(b,jb).tick();
 assert.equal(net.rows.length,count);
 assert.ok(!a.texts().includes('仅电脑已有')&&!b.texts().includes('仅电脑已有'));
});

test('large catch-up flushes per page and retries a failed page without duplicates',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice(),j=journal();
 const sender=createTextSyncCycle({site,conversation,transport:net.transport(),adapter:a.adapter,journal:journal()});
 const batches=[];
 const adapter={...b.adapter,applyBatch:events=>{batches.push(events.length);return b.adapter.applyBatch(events);}};
 const receiver=createTextSyncCycle({site,conversation,transport:net.transport(),adapter,journal:j});
 await sender.enroll();await receiver.enroll();
 for(let i=0;i<105;i++)a.send('catch-up '+i);
 await sender.tick();
 b.failNextSave();
 await assert.rejects(receiver.tick(),/flush failed/);
 assert.equal((await j.read()).cursor,0);
 assert.equal((await receiver.tick()).cursor,105);
 assert.deepEqual(batches,[100,100,5]);
 assert.deepEqual(b.texts().sort(),a.texts().sort());
});

test('first repair uploads recent history first and catches up without echo',async()=>{
 const net=await network(site),a=makeDevice(),b=makeDevice();
 for(let i=0;i<52;i++)a.send('recent '+i);
 const create=d=>createTextSyncCycle({site,conversation,transport:net.transport(),adapter:d.adapter,journal:journal(),repairHistory:true});
 const ac=create(a),bc=create(b);
 await ac.enroll();await bc.enroll();
 assert.equal((await ac.tick()).historyRepairPending,true);
 await bc.tick();
 assert.ok(b.texts().includes('recent 51'));
 assert.ok(!b.texts().includes('recent 0'));
 await ac.tick();await bc.tick();
 assert.deepEqual(a.texts().sort(),b.texts().sort());
});
