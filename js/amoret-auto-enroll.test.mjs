import test from 'node:test';
import assert from 'node:assert/strict';
import {sameMessageBaseline,acheronBaseline,ashveilBaseline} from './amoret-auto-enroll.mjs';
test('Acheron baseline accepts exact restored history regardless of order, rejects edits, new rows and malformed dates',()=>{
 const a={id:1,sender:'user',timestamp:new Date(1000),text:'原消息'},b={id:2,sender:'对方',timestamp:new Date(2000),text:'回复'};
 const remote=JSON.parse(JSON.stringify([b,a]));
 assert.equal(sameMessageBaseline([a,b],remote,acheronBaseline),true);
 assert.equal(sameMessageBaseline([a,b],[{...a,text:'不同'},b],acheronBaseline),false);
 assert.equal(sameMessageBaseline([a,b],[a],acheronBaseline),false);
 assert.equal(sameMessageBaseline([{...a,timestamp:'invalid'}],[a],acheronBaseline),false);
});
test('Ashveil baseline rejects a different message id, contact message change or missing history',()=>{
 const a={id:1,created_at:1,sender:'me',content_type:'text',text:'原消息'};
 assert.equal(sameMessageBaseline([a],[{...a}],ashveilBaseline),true);
 assert.equal(sameMessageBaseline([a],[{...a,id:2}],ashveilBaseline),false);
 assert.equal(sameMessageBaseline([a],[{...a,recalled:1}],ashveilBaseline),false);
 assert.equal(sameMessageBaseline([a],[],ashveilBaseline),false);
});

import {matchAcheronLegacy,acheronCanonicalScope} from './amoret-auto-enroll.mjs';
test('legacy remapped session uses original scope only for unique identical nonempty history and role',()=>{
 const m={id:1,sender:'user',timestamp:1000,text:'same'};
 const payload={sessionId:'original',appPrefix:'APP_'};
 const plan={sid:'original',entries:[['APP_original_chatMessages',[m]]]};
 const localSettings={partnerName:'Role',myName:'Me'};
 const opts={payload,plan,localId:'remapped',localMessages:[m],localSettings,remoteSettings:{...localSettings},localSessions:[{id:'remapped'}]};
 assert.deepEqual(matchAcheronLegacy(opts),{conversation:'original',localSessionId:'remapped'});
 assert.equal(matchAcheronLegacy({...opts,localMessages:[{...m,text:'different'}]}),null);
 assert.equal(matchAcheronLegacy({...opts,localSessions:[{id:'remapped'},{id:'other'}]}),null);
 assert.equal(matchAcheronLegacy({...opts,remoteSettings:{...localSettings,partnerName:'Other'}}),null);
 assert.equal(matchAcheronLegacy({...opts,localMessages:[],plan:{...plan,entries:[['APP_original_chatMessages',[]]]}}),null);
 assert.equal(acheronCanonicalScope({...payload,amoretSyncScope:{version:1,localSessionId:'original',conversation:'canonical'}}),'canonical');
 assert.equal(acheronCanonicalScope({...payload,amoretSyncScope:{version:1,localSessionId:'other',conversation:'canonical'}}),null);
});

import {compatibleAcheronHistory} from './amoret-auto-enroll.mjs';
test('partial common history permits unique alias, conflicting ID rejects',()=>{
 const a={id:1,sender:'user',timestamp:1000,text:'common1'},b={id:2,sender:'user',timestamp:2000,text:'common2'};
 const local=[a,b,{id:3,sender:'user',timestamp:3000,text:'local'}];
 const remote=[a,b,{id:4,sender:'user',timestamp:4000,text:'remote'}];
 assert.equal(compatibleAcheronHistory(local,remote),true);
 assert.equal(compatibleAcheronHistory(local,[a,{...b,text:'wrong'}]),false);
 assert.equal(compatibleAcheronHistory(local,[a]),false);
 assert.equal(compatibleAcheronHistory(local,[a],true),true);
});