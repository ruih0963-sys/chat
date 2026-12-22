import assert from 'node:assert/strict';
import {createHash,createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const deps=process.env.AMORET_BROWSER_DEPS;
const site=process.env.AMORET_SITE;
const url=process.env.AMORET_URL;
if(!deps||!url||!['acheron','ashveil'].includes(site))throw Error('Missing test environment');
const engine=process.env.AMORET_BROWSER||'chromium';
if(!['chromium','webkit'].includes(engine))throw Error('Unsupported browser engine');
const engines=await import(pathToFileURL(join(deps,'node_modules/playwright/index.mjs')).href);
const browser=await engines[engine].launch({headless:true});
const uid='00000000-0000-4000-8000-000000000001';
const rows=[];
const gates=new Map();
const claims=new Map();
const contexts=[];
const errors=[];
let cloudUnavailable=false,snapshot=null;
const cors={'access-control-allow-origin':new URL(url).origin,'access-control-allow-methods':'GET,POST,OPTIONS,DELETE','access-control-allow-headers':'authorization,apikey,content-type,prefer,x-upsert,cache-control','access-control-max-age':'600','vary':'Origin','content-type':'application/json'};
const vendor={
 '/ajax/libs/localforage/1.10.0/localforage.min.js':join(deps,'node_modules/localforage/dist/localforage.min.js'),
 '/ajax/libs/jszip/3.10.1/jszip.min.js':join(deps,'node_modules/jszip/dist/jszip.min.js')
};
async function mock(route){
 const request=route.request(), u=new URL(request.url());
 if(u.origin===new URL(url).origin)return route.continue();
 if(u.hostname==='cdnjs.cloudflare.com'&&vendor[u.pathname])return route.fulfill({body:await readFile(vendor[u.pathname]),contentType:'application/javascript'});
 if(!u.hostname.endsWith('.supabase.co'))return route.abort();
 const reply=(body,status=200)=>route.fulfill({status,headers:cors,body:JSON.stringify(body)});
 if(request.method()==='OPTIONS')return route.fulfill({status:200,headers:{...cors,'access-control-allow-headers':request.headers()['access-control-request-headers']||cors['access-control-allow-headers']},body:''});
 if(cloudUnavailable)return reply({message:'simulated offline'},503);
 const body=request.method()==='POST'?request.postDataJSON():null;
 if(u.pathname==='/rest/v1/amoret_sync_health'){
  if(!body)return reply([{scope_hash:createHash('sha256').update(JSON.stringify([uid,site,'scope:amoret-e2e-fixture'])).digest('hex')}]);
  assert.deepEqual(Object.keys(body).sort(),['site','device_hash','scope_hash','state','reason','cursor','sent','received','platform','observed_at'].sort());
  assert.equal(body.site,site);assert.match(body.device_hash,/^[a-f0-9]{64}$/);
  if(body.scope_hash!==null)assert.match(body.scope_hash,/^[a-f0-9]{64}$/);
  return reply([]);
 }
 if(u.pathname==='/rest/v1/amoret_sync_events'){
  if(body){
   for(const item of [body].flat()){
    assert.equal(item.site,site);assert.ok(!('user_id' in item));assert.ok(typeof item.envelope==='string');
    if(!rows.some(r=>r.event_id===item.event_id&&r.site===item.site))rows.push({...item,seq:rows.length+1});
   }
   return reply([]);
  }
  const id=u.searchParams.get('event_id')?.slice(3),after=Number(u.searchParams.get('seq')?.slice(3)||0);
  return reply(rows.filter(r=>r.site===site&&(!id||r.event_id===id||id.slice(1,-1).split(',').includes(r.event_id))&&r.seq>after).slice(0,Number(u.searchParams.get('limit')||100)));
 }
 if(u.pathname==='/rest/v1/amoret_sync_claims'){
  if(body){const k=body.site+'/'+body.claim_key;if(claims.has(k))return reply([]);claims.set(k,body.token);return reply([{token:body.token}]);}
  const k=u.searchParams.get('site').slice(3)+'/'+u.searchParams.get('claim_key').slice(3);
  return reply(claims.has(k)?[{token:claims.get(k)}]:[]);
 }
 if(u.pathname==='/rest/v1/rpc/amoret_claim_background'){
  const k=body.p_site+'/'+body.p_scope_hash;if(gates.has(k))return reply(false);gates.set(k,true);return reply(true);
 }
 if(u.pathname.includes('/storage/v1/object/list/'))return reply(snapshot?[{id:'fixture-snapshot',name:snapshot.name,metadata:{size:snapshot.data.length}}]:[]);
 if(snapshot&&u.pathname==='/storage/v1/object/authenticated/amoret-backups/'+uid+'/'+site+'/'+snapshot.name)
   return route.fulfill({status:200,headers:{...cors,'content-type':'application/octet-stream'},body:snapshot.data});
 // Never permit a real backend request or a backup write in test.
 return reply({message:'blocked non-test backend operation'},403);
}
async function openDevice(device,seed=true){
 const ctx=await browser.newContext({serviceWorkers:'block'});
 contexts.push(ctx);
 await ctx.route('**/*',mock);
 const page=await ctx.newPage();
 page.on('pageerror',e=>{errors.push(String(e.message));console.error('page error:',e.message);});
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(s=>!!window.AmoretTextSyncAuto&&!!window.AmoretBackup&&(s==='acheron'?typeof amoretLoadedSession!=='undefined'&&!!amoretLoadedSession&&amoretLoadedSession===SESSION_ID:!!window.__eunoia?.db?.ready),site,{timeout:90000});
 if(seed&&site==='acheron'){
  await page.evaluate(async()=>{
   const id='amoret-e2e-fixture';
   await localforage.setItem(APP_PREFIX+'sessionList',[{id,name:'Test'}]);
   await localforage.setItem(APP_PREFIX+'lastSessionId',id);
   await localforage.setItem(APP_PREFIX+id+'_chatMessages',[{id:100,sender:'user',text:'fixture history',type:'normal',timestamp:new Date(1000)}]);
   const cfg=getDefaultSettings();cfg.autoSendEnabled=false;cfg.replyEnabled=false;
   await localforage.setItem(APP_PREFIX+id+'_chatSettings',cfg);
   location.hash=id;
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof amoretLoadedSession!=='undefined'&&amoretLoadedSession==='amoret-e2e-fixture'&&!!window.AmoretTextSyncAuto,{},{timeout:90000});
 }else if(seed&&site==='ashveil'){
  await page.evaluate(async()=>{
   const {db,dbm}=window.__eunoia;
   const c=db.prepare("SELECT id FROM contacts WHERE kind='person' ORDER BY id LIMIT 1").get();
   if(!c)throw Error('Missing seeded contact');
   db.prepare("UPDATE contacts SET created_at=12345,name='Test' WHERE id=?").run(c.id);
   db.prepare('UPDATE contact_settings SET proactive_enabled=0 WHERE contact_id=?').run(c.id);
   db.prepare("INSERT INTO chat_messages(contact_id,sender,content_type,text,created_at) VALUES(?,'me','text','fixture history',1)").run(c.id);
   if(!await dbm.flushNow())throw Error('Fixture flush failed');
  });
 }
 await page.evaluate(async({site,uid,device})=>{
  const key=await crypto.subtle.importKey('raw',new Uint8Array(32).fill(17),'AES-GCM',false,['encrypt','decrypt']);
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('amoret-private-backup-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('config');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  await new Promise((resolve,reject)=>{const tx=db.transaction('config','readwrite');tx.objectStore('config').put({key,device,enabled:false,session:{user:{id:uid,email:'test@example.invalid'},access_token:'test-only',refresh_token:'test-only',expires_at:Date.now()+3600000}},site);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();
 },{site,uid,device});
 return page;
}
async function action(page,action,mutation=null){
 return page.evaluate(async({site,action,mutation})=>{
  const pilot=window.AmoretTextSyncPilot;
  if(site==='acheron')return pilot.run(action,null,mutation);
  const id=window.__eunoia.db.prepare("SELECT id FROM contacts WHERE kind='person' ORDER BY id LIMIT 1").get().id;
  return pilot.run(action,id,null,mutation);
 },{site,action,mutation});
}
async function add(page,txt){
 return page.evaluate(async({site,txt})=>{
  if(site==='acheron'){
   messages.push({id:200,sender:'user',text:txt,type:'normal',timestamp:new Date(2000),status:'sent',favorited:false});
   await localforage.setItem(getStorageKey('chatMessages'),messages);
   return 200;
  }
  const {db,dbm}=window.__eunoia;
  const id=db.prepare("SELECT id FROM contacts WHERE kind='person' ORDER BY id LIMIT 1").get().id;
  const r=db.prepare("INSERT INTO chat_messages(contact_id,sender,content_type,text,created_at) VALUES(?,'me','text',?,2)").run(id,txt);
  assertBrowser(await dbm.flushNow());
  return Number(r.lastInsertRowid);
  function assertBrowser(x){if(!x)throw Error('flush failed');}
 },{site,txt});
}
async function texts(page){
 return page.evaluate(s=>s==='acheron'?messages.map(m=>m.text):window.__eunoia.db.prepare('SELECT text FROM chat_messages ORDER BY id').all().map(r=>r.text),site);
}
async function checkTyping(page){
 // Drive real send/receipt timers on the isolated browser's clock.
 await page.clock.install();
 await page.clock.pauseAt(new Date(Date.now()+2000));
 async function after(ms,count,shown,label){
  await page.clock.runFor(ms);
  const state=await page.evaluate(()=>({
   count:messages.filter(m=>m.text==='fixture reply').length,
   shown:getComputedStyle(document.getElementById('typing-indicator-wrapper')).display!=='none'
  }));
  assert.deepEqual(state,{count,shown},label);
 }
 await page.evaluate(()=>{
  window.originalRandom=Math.random;
  Math.random=()=>0.5;
  Object.assign(settings,{replyDelayMin:400,replyDelayMax:400,typingIndicatorEnabled:true,
   allowReadNoReply:false,readNoReplyChance:1,combineReplyCards:false,autoCollectCardsEnabled:false});
  customReplies=['fixture reply'];
  sendMessage('first');
  settings.allowReadNoReply=true;
  sendMessage('second');
 });
 await after(3000,0,false,'cancelled by read without reply');
 assert.equal(await page.evaluate(()=>messages.at(-1).status),'read');

 await page.evaluate(()=>{settings.allowReadNoReply=false;sendMessage('normal');});
 await after(550,0,true,'scheduled reply');
 await after(700,1,false,'finished reply');
 await page.evaluate(()=>{Math.random=()=>0.8;simulateReply();});
 await after(500,2,true,'still composing the second message');
 await after(400,3,true,'last message is fading out');
 await page.evaluate(()=>{Math.random=()=>0.5;simulateReply();});
 await after(300,3,true,'previous fade must not hide a new reply');
 await after(500,4,false,'overlapping replies finished');
 // A second delivery can overlap a first one before fading even starts.
 await page.evaluate(()=>simulateReply());
 await after(350,4,true,'first round started');
 await page.evaluate(()=>simulateReply());
 await after(330,5,true,'another round is still pending');
 await after(400,6,false,'both rounds delivered');
 await page.evaluate(()=>{customReplies=[];sendMessage('no cards');});
 await after(800,6,false,'empty library');
 await page.evaluate(()=>{Math.random=window.originalRandom;delete window.originalRandom;});
 await page.clock.resume();
 console.log('PASS: typing clears after cancel, delivery, overlapping rounds and empty replies');
}
async function sync(page){return action(page,'syncOnce');}
try{
 const page=await openDevice('1'.repeat(32));
 await page.waitForFunction(()=>document.querySelector('#welcome-animation')?.style.display==='none'||document.querySelector('#welcome-animation')?.classList.contains('hidden'),{},{timeout:30000});
 assert.deepEqual(await texts(page),['fixture history']);
 await page.evaluate(()=>localStorage.setItem('amoret-text-sync-auto-v1:acheron',JSON.stringify({site:'acheron',userId:'old',conversation:'old'})));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.AmoretTextSyncAuto&&amoretLoadedSession==='amoret-e2e-fixture',{},{timeout:30000});
 await page.waitForFunction(()=>document.querySelector('#welcome-animation')?.style.display==='none'||document.querySelector('#welcome-animation')?.classList.contains('hidden'),{},{timeout:30000});
 assert.deepEqual(await texts(page),['fixture history']);
 assert.equal(await page.evaluate(()=>window.AmoretTextSyncAuto.managed()),false);
 assert.equal(await page.evaluate(()=>localStorage.getItem('amoret-text-sync-auto-v1:acheron')),null);
 if(site==='acheron')await checkTyping(page);
 await page.evaluate(()=>window.AmoretBackup.open());
 await page.getByText('立即备份',{exact:true}).waitFor({timeout:15000});
 assert.equal(await page.getByText('双设备同步（试验版）',{exact:true}).count(),0);
 console.log('PASS: local history survives reload; startup and backup panel work; old enrollment removed');
 console.log('page errors:',JSON.stringify(errors));
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
