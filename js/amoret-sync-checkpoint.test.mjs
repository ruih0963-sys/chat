import test from 'node:test';
import assert from 'node:assert/strict';
import {validateCheckpoint,checkpointBaseline} from './amoret-sync-checkpoint.mjs';
const identity={site:'acheron',userId:'00000000-0000-4000-8000-000000000001',conversation:'canonical',localSessionId:'legacy'};
const marker='a'.repeat(64);
const row={id:12.5,sender:'user',text:'edited',timestamp:1000,type:'normal',_amoretSyncOrigin:marker};
const k=JSON.stringify(['canonical','12.5',1000,'user']);
const raw={version:1,...identity,journal:{version:1,cursor:14,seen:{[k]:true},identities:{[k]:marker},outbox:[{event_id:'00000000-0000-4000-8000-000000000002',site:'acheron',envelope:'a'.repeat(50)}],tombstones:{['b'.repeat(64)]:'delete'},replyJobs:['do not copy']}};
test('checkpoint retains cursor and encrypted outbox but not reply jobs',()=>{
 const cp=validateCheckpoint(raw,identity);
 assert.equal(cp.journal.cursor,14);assert.equal(cp.journal.outbox.length,1);assert.equal(cp.journal.replyJobs,undefined);
 assert.equal(checkpointBaseline([row],[{...row}],cp),true);
 assert.equal(checkpointBaseline([row],[{...row,_amoretSyncOrigin:undefined}],cp),false);
 assert.equal(checkpointBaseline([row],[{...row,text:'different'}],cp),false);
 assert.equal(checkpointBaseline([row,row],[row,row],cp),false);
});
test('reject wrong account, scope, invalid cursor and invalid keys',()=>{
 assert.throws(()=>validateCheckpoint(raw,{...identity,localSessionId:'other'}));
 assert.throws(()=>validateCheckpoint(raw,{...identity,userId:'00000000-0000-4000-8000-000000000003'}));
 assert.throws(()=>validateCheckpoint({...raw,journal:{...raw.journal,cursor:-1}},identity));
 assert.throws(()=>validateCheckpoint({...raw,journal:{...raw.journal,seen:{bad:true}}},identity));
});
