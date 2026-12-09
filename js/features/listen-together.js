/* Listen together: simulated partner, single existing audio element, session-scoped records. */
(function(){
'use strict';
const DEFAULT_THOUGHTS=["这首歌好适合现在听。","这一段旋律好舒服。","想把这首歌留在今天。","这首歌让我想起一些事情。","我们一起听的感觉真好。","好喜欢这个前奏。","这段旋律很温柔。","这首歌好像有自己的故事。","听着听着就安静下来了。","这首歌可以再听一次。","这个节奏很舒服。","想和你分享这段旋律。","这一刻就慢一点吧。","好像很适合夜晚。","这首歌有一点怀旧。","这段旋律让我想发呆。","突然觉得很安心。","好喜欢现在的氛围。","听到这里心情好了些。","这首歌的感觉很特别。","想把今天记下来。","这一段很有画面感。","好像在散步一样。","这首歌适合慢慢听。","不知不觉听了好久。","现在这样就挺好的。","这首歌让我想到下雨天。","好适合放空脑袋。","这一段想收藏起来。","听完还想再听一遍。","有点想和你一起散步。","这首歌的情绪很细腻。","突然想起了以前的事情。","这段旋律像一封信。","我们再听一首吧。","今天的歌单很合我心意。","这个瞬间想留久一点。","听起来像在看一部电影。","这首歌好像有一点寂寞。","现在的心情很适合这首。","这段旋律让人放松。","好像时间都慢下来了。","想安静听完这一首。","有些歌听一次就会记住。","这个声音很有意思。","这一首很适合分享。","喜欢和你交换音乐。","这首歌听起来很有层次。","好想知道你听这首时在想什么。","谢谢你陪我听歌。"];
const DEFAULT_API='https://eunoia-music.pages.dev';
const API_KEY='listenNeteaseProxyV4';
// Public resolvers also used by Eunoia. Only probe tracks identified as free;
// never retry explicit rights denials, VIP tracks, or trial-only audio.
const PUBLIC_FREE_RESOLVERS=['https://api.injahow.cn','https://api.qijieya.cn'];
const $=id=>document.getElementById(id);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const ready=()=>typeof SESSION_ID!=='undefined'&&!!SESSION_ID&&typeof settings!=='undefined'&&typeof messages!=='undefined';
const tell=(s,t='info')=>{if(typeof showNotification==='function')showNotification(s,t,3000);};
const save=()=>{if(typeof throttledSaveData==='function')throttledSaveData();};
const bridge=()=>window.ChatMusic;
const now=()=>Date.now();
let serial=0, overlay=null, screen=null, mini=null, boundSession=null, activeId=null, openedFull=false, importBusy=false, importCancelled=false, trackToken=null, lastCommentToken=null, lastError=null;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
function button(text,fn,cls=''){const b=el('button','lt-btn '+cls,text);b.type='button';b.onclick=fn;return b;}
function input(type,value,placeholder){const e=el('input','lt-input');e.type=type;e.value=value||'';if(placeholder)e.placeholder=placeholder;return e;}
const library=()=>Array.isArray(settings.listenThoughts)?settings.listenThoughts:DEFAULT_THOUGHTS;
const songs=()=>bridge()?bridge().getSongs():[];
const current=()=>bridge()?bridge().getCurrent():null;
const audio=()=>$('audio');
const fmt=s=>{s=Math.max(0,Math.floor(Number(s)||0));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');};
const short=s=>{s=Math.max(0,Math.floor(Number(s)||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const find=id=>messages.find(m=>m.type==='listen-together'&&m.listen&&String(m.id)===String(id));
const active=()=>messages.find(m=>m.type==='listen-together'&&m.listen&&m.listen.state==='active');
const pending=()=>messages.find(m=>m.type==='listen-together'&&m.listen&&m.listen.state==='pending');
function indexFor(ref){return songs().findIndex(s=>s&&(ref.neteaseId?String(s.neteaseId)===String(ref.neteaseId):s.url===ref.url&&s.title===ref.title));}
function refFor(s){return {title:String(s.title||'未知歌曲'),sub:String(s.sub||''),url:String(s.url||''),neteaseId:s.neteaseId||null};}
function append(type,side,text,extra){let id=now()+(++serial%1000);while(messages.some(m=>String(m.id)===String(id)))id++;const m={id,sender:side==='user'?'user':(settings.partnerName||'对方'),text,timestamp:new Date(),status:side==='user'?'read':'received',favorited:false,type,...extra};addMessage(m);save();return m;}
function startInvite(side,index){
 if(!ready()||!bridge()){tell('播放器尚未加载');return false;}tick();
 if(active()||pending()){tell('请先结束当前一起听或邀请');return false;}
 const s=songs()[index];if(!s){tell('请先添加歌曲','warning');return false;}
 const t=now(),l={side,song:refFor(s),state:'pending',createdAt:t,expiresAt:t+300000};
 if(side==='user'){l.replyAt=t+5000+Math.floor(Math.random()*25001);l.accept=Math.random()<.55;}
 append('listen-together',side,'[一起听歌邀请]',{listen:l});close();return true;
}
function maybeAuto(ids){if(!ready()||!bridge()||overlay||active()||pending()||window._companionSilentTrigger||!Array.isArray(ids)||!ids.length||!songs().length)return;if(!messages.some(m=>m.sender==='user'&&m.type==='normal'&&ids.includes(m.id)))return;if(Math.random()<.05)startInvite('partner',Math.floor(Math.random()*songs().length));}
function refresh(m){document.querySelectorAll('.lt-record').forEach(e=>{if(e.dataset.listenId===String(m.id))e.replaceWith(render(m));});}
function update(m){save();refresh(m);}
function respond(id,accept){if(!ready())return;const m=find(id);if(!m||m.listen.state!=='pending'||m.listen.side!=='partner')return;if(now()>=m.listen.expiresAt){m.listen.state='expired';update(m);return;}resolveInvite(m,accept);}
function resolveInvite(m,accept){
 const l=m.listen;if(l.state!=='pending')return;
 if(!accept){l.state='refused';l.respondedAt=now();update(m);return;}
 if(active()){l.state='expired';update(m);return;}
 const i=indexFor(l.song);
 if(i<0||!bridge()){l.state='unavailable';update(m);tell('起始歌曲已不在歌单中','warning');return;}
 const t=now();Object.assign(l,{state:'active',startedAt:t,respondedAt:t,nextOpAt:t+300000,nextExitAt:t+600000});
 activeId=String(m.id);openedFull=true;trackToken=null;lastCommentToken=null;lastError=null;update(m);close();showFull();
 bridge().playIndex(i);
}
function end(m,who){if(!m||m.listen.state!=='active')return;const t=now();m.listen.state='ended';m.listen.endedAt=t;m.listen.endedBy=who;m.listen.durationMs=Math.max(0,t-m.listen.startedAt);if(bridge())bridge().stop();activeId=null;openedFull=false;hidePlayer();update(m);append('listen-note',who,'[一起听歌已结束]',{listenNote:{text:(who==='user'?'我结束了':'对方结束了')+'一起听 · 本次 '+fmt(m.listen.durationMs/1000)}});}
function note(text){append('listen-note','partner','[一起听歌感想]',{listenNote:{text:String(text)}});}
function total(t){return messages.reduce((sum,m)=>{const l=m.type==='listen-together'&&m.listen;if(!l)return sum;if(l.state==='ended')return sum+Math.max(0,Number(l.durationMs)||0);if(l.state==='active')return sum+Math.max(0,t-l.startedAt);return sum;},0);}
function render(m){
 const wrap=el('div','message-wrapper '+(m.sender==='user'?'sent':'received')+' lt-record');wrap.dataset.id=String(m.id);wrap.dataset.msgId=String(m.id);wrap.dataset.listenId=String(m.id);
 const card=el('div','lt-card');
 if(m.type==='listen-note'){card.append(el('div','lt-note',m.listenNote?.text||'一起听歌'));wrap.append(card);return wrap;}
 const l=m.listen;card.append(el('strong','lt-heading','♫ 一起听歌'),el('div','lt-muted',l.side==='user'?'我发出的邀请':(settings.partnerName||'对方')+'发出的邀请'),el('div','lt-song',l.song.title),el('div','lt-muted',l.song.sub));
 const labels={pending:l.side==='user'?'等待对方回应':'等待你的回应',refused:l.side==='user'?'对方拒绝了邀请':'你拒绝了邀请',expired:'邀请已失效',active:'已接受 · 正在一起听',ended:'已结束 · '+fmt(l.durationMs/1000),unavailable:'歌曲不可用，邀请结束'};
 card.append(el('div','lt-state',labels[l.state]||'已结束'));
 if(l.state==='pending'&&l.side==='partner'){const row=el('div','lt-row');row.append(button('拒绝',()=>respond(m.id,false)),button('接受邀请',()=>respond(m.id,true),'lt-primary'));card.append(row);}
 if(l.state==='active')card.append(button('打开一起听',showFull,'lt-primary'));
 wrap.append(card);return wrap;
}
function onTrackStarted(){if(!ready()||!active())return;const s=current();if(!s)return;const key=trackToken||String(s.url||s.title);if(key===lastCommentToken)return;lastCommentToken=key;const lib=library().filter(x=>typeof x==='string'&&x.trim());if(lib.length&&Math.random()<.10)note(pick(lib));}
function onTrackChange(s){trackToken=String(s?.url||s?.title||'')+':'+now()+':'+(++serial);lastError=null;if(ready()&&activeId&&s){const m=active();if(m&&String(m.id)===activeId){m.listen.currentSong=refFor(s);save();}}refreshPlayer();}
function parseLyrics(raw){if(typeof raw!=='string')return [];const out=[];let offset=0;const om=raw.match(/\[offset:([+-]?\d+)\]/i);if(om)offset=Number(om[1])/1000;for(const line of raw.split(/\r?\n/)){const stamps=[...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];const text=line.replace(/\[[^\]]*\]/g,'').trim();if(!text)continue;for(const a of stamps){out.push({at:Math.max(0,+a[1]*60 + +a[2]+(a[3]?Number('0.'+a[3]):0)+offset),text});}}return out.sort((a,b)=>a.at-b.at);}
function avatar(role){const src=role==='me'?DOMElements.me.avatar:DOMElements.partner.avatar;const box=el('div','lt-avatar');const img=src?.querySelector('img');if(img){const e=el('img');e.src=img.src;box.append(e);}else box.textContent=role==='me'?'我':(settings.partnerName||'她').slice(0,1);return box;}
function hidePlayer(){if(screen)screen.remove();if(mini)mini.remove();screen=mini=null;}
function showFull(){if(!ready()||!active())return;openedFull=true;if(mini){mini.remove();mini=null;}if(screen)screen.remove();
 const p=el('div','lt-screen');screen=p;const head=el('div','lt-row lt-head');head.append(button('⌄ 收起',minimize),el('strong','','正在一起听'),button('结束',()=>end(active(),'user')));p.append(head);
 const art=el('div','lt-art');art.append(el('div','lt-disc','♫'));p.append(art);
 const title=el('div','lt-full-title');title.id='lt-full-title';const sub=el('div','lt-muted');sub.id='lt-full-sub';p.append(title,sub);
 const av=el('div','lt-avatars');av.append(avatar('me'),el('span','','♡'),avatar('partner'));p.append(av);
 const tm=el('div','lt-muted');tm.id='lt-times';p.append(tm);const lyrics=el('div','lt-lyrics');lyrics.id='lt-lyrics';p.append(lyrics);
 const range=input('range','0');range.id='lt-progress';range.min=0;range.max=1000;range.oninput=()=>{const a=audio();if(a&&Number.isFinite(a.duration)&&a.duration>0)a.currentTime=Number(range.value)/1000*a.duration;};p.append(range);
 const time=el('div','lt-muted');time.id='lt-progress-label';p.append(time);
 const ctr=el('div','lt-row lt-controls');const play=button('播放',()=>bridge()?.toggle());play.id='lt-play';ctr.append(button('上一首',()=>bridge()?.prev()),play,button('下一首',()=>bridge()?.next()));p.append(ctr);
 const bottom=el('div','lt-row');bottom.append(button('选歌',()=>chooseSong(true)),button('歌词',lyricsEditor),button('感想库',thoughtUI));p.append(bottom);document.body.append(p);refreshPlayer();
}
function minimize(){openedFull=false;if(screen){screen.remove();screen=null;}if(mini)mini.remove();if(!active())return;mini=el('div','lt-mini');const text=el('div','lt-mini-text');text.id='lt-mini-text';const play=button('播放',()=>bridge()?.toggle());play.id='lt-mini-play';mini.append(button('♫',showFull),text,play,button('结束',()=>end(active(),'user')));text.onclick=showFull;document.body.append(mini);refreshPlayer();}
let lyricCacheRaw=null,lyricCache=[],lyricLine=-2;
function refreshPlayer(){if(!ready())return;const m=active();if(!m)return;const s=current(),a=audio(),t=now();const set=(id,v)=>{const e=$(id);if(e&&e.textContent!==v)e.textContent=v;};
 set('lt-full-title',s?.title||m.listen.song.title);set('lt-full-sub',s?.sub||'');set('lt-times','本次 '+fmt((t-m.listen.startedAt)/1000)+'  ·  累计 '+fmt(total(t)/1000));set('lt-mini-text',(s?.title||m.listen.song.title)+' · '+fmt((t-m.listen.startedAt)/1000));set('lt-play',a&&!a.paused?'暂停':'播放');set('lt-mini-play',a&&!a.paused?'暂停':'播放');
 if(a){const prog=$('lt-progress');if(prog&&Number.isFinite(a.duration)&&a.duration>0)prog.value=Math.round(a.currentTime/a.duration*1000);set('lt-progress-label',short(a.currentTime)+' / '+short(a.duration)+(lastError?' · '+lastError:''));}
 const box=$('lt-lyrics');if(box){const raw=s?.lrc||'';if(raw!==lyricCacheRaw){lyricCacheRaw=raw;lyricCache=parseLyrics(raw);lyricLine=-2;}let at=-1;for(let i=0;i<lyricCache.length;i++){if(lyricCache[i].at<=(a?.currentTime||0))at=i;else break;}if(at!==lyricLine||!box.children.length){lyricLine=at;box.replaceChildren();if(!lyricCache.length)box.append(el('div','lt-muted','暂无同步歌词，可手动添加 LRC'));else{for(let i=Math.max(0,at-2);i<Math.min(lyricCache.length,at+4);i++)box.append(el('div',i===at?'lt-lyric-active':'lt-muted',lyricCache[i].text));}}}
}
function close(){if(overlay){overlay.remove();overlay=null;}}
function panel(title){close();overlay=el('div','lt-overlay');const p=el('section','lt-panel');const h=el('div','lt-row lt-head');h.append(el('strong','',title),button('关闭',close));p.append(h);overlay.append(p);overlay.onclick=e=>{if(e.target===overlay)close();};document.body.append(overlay);return p;}
function open(){if(!ready()||!bridge()){tell('播放器尚未加载，请稍后再试');return;}tick();if(active()){showFull();return;}const p=panel('一起听歌');p.append(el('div','lt-muted','历史累计 '+fmt(total(now())/1000)));
 const pendingMsg=pending();if(pendingMsg)p.append(el('div','lt-muted','当前有一条邀请等待回应，请在聊天记录中查看。'));
 const invite=button('邀请她一起听',()=>chooseSong(false),'lt-primary');invite.disabled=!!pendingMsg;p.append(invite,button('网易云链接导入',importUI),button('听歌感想库',thoughtUI));}
function chooseSong(during){if(!bridge())return;const p=panel(during?'选择歌曲':'选择起始歌曲');const search=input('search','','搜索歌曲或歌手');p.append(search);const list=el('div','lt-list');p.append(list);const draw=()=>{list.replaceChildren();const q=search.value.toLowerCase();songs().forEach((s,i)=>{if((s.title+' '+s.sub).toLowerCase().includes(q))list.append(button(s.title+' · '+(s.sub||''),()=>{if(during){close();bridge().playIndex(i);}else startInvite('user',i);},'lt-song-btn'));});if(!list.children.length)list.append(el('div','lt-muted','暂无匹配歌曲'));};search.oninput=draw;draw();p.append(button('导入网易云歌曲',importUI));}
function thoughtUI(){const p=panel('听歌感想字卡库');p.append(el('div','lt-muted',library().length+' 条 · 每首歌开始播放时有 10% 概率发表感想'));const add=input('text','','新增感想');add.maxLength=300;p.append(add,button('添加',()=>{const v=add.value.trim();if(!v)return;settings.listenThoughts=[...library(),v];save();thoughtUI();},'lt-primary'));const list=el('div','lt-list');library().forEach((v,i)=>{const row=el('div','lt-bank-row');const field=input('text',v);field.maxLength=300;row.append(field,button('保存',()=>{const t=field.value.trim();if(!t)return;const a=library().slice();a[i]=t;settings.listenThoughts=a;save();tell('已保存','success');}),button('删除',()=>{settings.listenThoughts=library().filter((_,j)=>j!==i);save();thoughtUI();}));list.append(row);});p.append(list,button('恢复内置50条',()=>{if(confirm('替换当前感想库？')){settings.listenThoughts=DEFAULT_THOUGHTS.slice();save();thoughtUI();}}));}
function lyricsEditor(){const s=current();if(!s||!bridge())return;const p=panel('同步歌词（LRC）');p.append(el('div','lt-muted','粘贴有时间戳的歌词，例如 [00:12.30] 歌词内容'));const area=el('textarea','lt-input');area.rows=9;area.value=s.lrc||'';p.append(area,button('保存歌词',()=>{bridge().setLyrics(s,area.value);lyricCacheRaw=null;close();refreshPlayer();},'lt-primary'));}
function parseShare(str){const m=String(str).match(/https?:\/\/[^\s<>"']+/i);if(!m)throw Error('请粘贴网易云歌曲或歌单的完整分享链接');const u=new URL(m[0].replace(/[，。！？）]+$/,''));if(!['music.163.com','y.music.163.com','www.music.163.com','163cn.tv','www.163cn.tv'].includes(u.hostname))throw Error('仅支持网易云音乐分享链接');const route=(u.pathname+u.hash).match(/\/(playlist|song)(?:\/|\?|$)/i);const id=(u.href.match(/[?&]id=(\d+)(?:[&#]|$)/i)||[])[1]||(u.pathname.match(/\/(?:playlist|song)\/(\d+)/i)||[])[1];if(!route||!id)throw Error('短链接需先在网易云打开，再复制含 song 或 playlist 和 id 的完整链接');return {kind:route[1].toLowerCase(),id};}
function apiBase(){const raw=String(localStorage.getItem(API_KEY)||DEFAULT_API).trim().replace(/\/+$/,'');const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('解析服务必须是 HTTPS 地址（不含查询参数）');return raw;}
async function api(path,params){
 const target=new URL('https://music.163.com/api'+path);
 Object.entries(params).forEach(([k,v])=>target.searchParams.set(k,String(v)));
 const proxy=new URL(apiBase()+'/');proxy.searchParams.set('url',target.href);
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
 try{const res=await fetch(proxy.href,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!res.ok)throw Error('中转 HTTP '+res.status);const j=await res.json();if(j.code!==undefined&&Number(j.code)!==200)throw Error('网易云返回 '+j.code);return j;}finally{clearTimeout(timer);}
}
function safeHTTPS(v){try{const u=new URL(v);if(u.username||u.password)return null;
 // The provider often issues HTTP CDN addresses. Upgrade only known NetEase music CDN hosts; never change the path or token.
 if(u.protocol==='http:'&&/(^|\.)(music\.126\.net|music\.163\.com)$/i.test(u.hostname))u.protocol='https:';
 return u.protocol==='https:'?u.href:null;}catch(e){return null;}}
const known=v=>v!==null&&v!==undefined&&v!=='';
const feeOK=v=>known(v)&&[0,8].includes(Number(v));
function trialFlag(v){return !!(v&&(v.resConsumable===true||v.userConsumable===true));}
function feeReason(v){if(!known(v))return '歌曲权限未知';if(Number(v)===1)return 'VIP歌曲';if(Number(v)===4)return '需购买专辑';return '其他付费或未知权限（fee='+String(v)+')';}
function restriction(s,p){if(!s)return '缺少歌曲详情';if(!feeOK(s.fee))return feeReason(s.fee);
 if(p){if(known(p.fee)&&!feeOK(p.fee))return feeReason(p.fee);if(known(p.st)&&Number(p.st)<0)return '版权或地区受限';
 if(trialFlag(p.freeTrialPrivilege))return '仅试听';
 // Some API versions use plLevel instead of pl; a zero bitrate alone is not conclusive when a positive level is supplied.
 if(known(p.pl)&&Number(p.pl)===0&&(!p.plLevel||p.plLevel==='none'))return '当前无播放权限';}
 return null;}
function freeTrack(s,p){return !restriction(s,p);}
function normalizeDetail(s){return {...s,dt:s.dt??s.duration,ar:s.ar||s.artists||[]};}
async function songDetails(ids){const out=[];for(let i=0;i<ids.length;i+=20){const batch=ids.slice(i,i+20);if(!batch.length)continue;const j=await api('/song/detail',{id:batch[0],ids:JSON.stringify(batch.map(Number))});const priv=new Map((j.privileges||[]).map(p=>[String(p.id),p]));for(const row of j.songs||[]){const s=normalizeDetail(row);out.push({s,p:priv.get(String(s.id))||s.privilege});}}return out;}
async function retryOnce(fn){try{return await fn();}catch(e){await new Promise(resolve=>setTimeout(resolve,1000));return fn();}}
function evaluateAudio(s,p,a){const blocked=restriction(s,p);if(blocked)return {reason:blocked};
 if(!a)return {reason:'接口未提供播放地址'};
 if((known(a.fee)&&!feeOK(a.fee))||trialFlag(a.freeTrialPrivilege)||trialFlag(a.freeTimeTrialPrivilege)||a.freeTrialInfo!=null&&Object.keys(a.freeTrialInfo).length>0)return {reason:'付费或仅试听',blocked:true};
 if([401,403,451].includes(Number(a.code)))return {reason:'播放权限或地区受限',blocked:true};
 if(Number(a.code)!==200||!a.url)return {reason:'接口未提供播放地址'};
 const url=safeHTTPS(a.url);if(!url)return {reason:'音频地址不支持安全播放'};
 const expected=Number(s.dt), actual=Number(a.time);
 if(expected>0&&actual>0&&actual<expected-15000)return {reason:'音频时长不足（疑似试听）'};
 return {url};}
async function resolveFreeTrack(s,p,verify=false){
 const blocked=restriction(s,p);if(blocked)return {reason:blocked,blocked:true};
 const seconds=Number(s.dt)/1000;let reason='接口未提供播放地址',hadResponse=false;
 for(const br of [320000,128000]){
  let j;try{j=await api('/song/enhance/player/url',{ids:JSON.stringify([Number(s.id)]),br});hadResponse=true;}catch(e){if(/(?:401|403|451)/.test(String(e?.message||e)))return {reason:'播放权限或地区受限',blocked:true};continue;}
  const a=(j.data||[]).find(x=>String(x.id)===String(s.id));
  const result=evaluateAudio(s,p,a);
  if(result.blocked||/试听/.test(result.reason||''))return result;
  if(result.url){
   if(!verify)return {...result,resolver:'netease'};
   const issue=await checkAudio(result.url,seconds);
   if(!issue)return {...result,resolver:'netease'};
   if(/试听/.test(issue))return {reason:issue,blocked:true};
   reason=issue;
  }else reason=result.reason;
 }
 if(!hadResponse)throw Error('网易云播放接口请求失败');
 if(!Number.isFinite(seconds)||seconds<=0)return {reason:'无法确认完整歌曲时长'};
 for(const host of PUBLIC_FREE_RESOLVERS){
  const endpoint=host+'/meting/?server=netease&type=url&id='+encodeURIComponent(String(s.id));
  const issue=await checkAudio(endpoint,seconds);
  if(!issue)return {url:endpoint,resolver:'public-free'};
  if(/试听/.test(issue))return {reason:issue,blocked:true};
  reason=issue;
 }
 return {reason:'主接口及备用音源均不可播放（'+reason+'）'};
}
async function refreshNetease(song){const d=await songDetails([String(song.neteaseId)]);if(!d.length)return null;const res=await resolveFreeTrack(d[0].s,d[0].p);if(!res.url)return null;return res.url;}
async function idsFor(parsed){if(parsed.kind==='song')return {ids:[parsed.id],details:[]};const j=await api('/playlist/detail',{id:parsed.id});const pl=j.result||j.playlist;if(!pl)throw Error('公开歌单不可读取，请检查歌单是否公开');const tracks=Array.isArray(pl.tracks)?pl.tracks:[];const list=Array.isArray(pl.trackIds)&&pl.trackIds.length?pl.trackIds:tracks;if(!list.length)throw Error('接口未返回歌单歌曲列表');const priv=new Map((j.privileges||[]).map(p=>[String(p.id),p]));return {ids:[...new Set(list.map(t=>String(t.id)).filter(x=>/^\d+$/.test(x)))],details:tracks.filter(t=>t.name&&known(t.fee)).map(t=>({s:normalizeDetail(t),p:priv.get(String(t.id))||t.privilege}))};}
function checkAudio(url,expected){return new Promise(resolve=>{const a=new Audio();let settled=false;const finish=v=>{if(settled)return;settled=true;clearTimeout(timer);a.onloadedmetadata=a.ondurationchange=a.onerror=null;a.removeAttribute('src');a.load();resolve(v);};const timer=setTimeout(()=>finish('音频检测超时'),18000);a.preload='metadata';const inspect=()=>{const d=a.duration;if(!Number.isFinite(d)||d<=0)return;if(expected>0&&d<expected-15){finish('音频时长不足（疑似试听）');return;}finish(null);};a.onloadedmetadata=inspect;a.ondurationchange=inspect;a.onerror=()=>finish('音频加载失败（网络或地址）');a.src=url;});}
async function importLink(str,status){if(importBusy)return;importBusy=true;importCancelled=false;try{const parsed=parseShare(str);status('已识别 '+(parsed.kind==='playlist'?'歌单':'单曲')+' ID '+parsed.id+'，正在读取…');const data=await idsFor(parsed),ids=data.ids,seed=new Map(data.details.map(x=>[String(x.s.id),x]));if(!ids.length)throw Error('没有读取到歌曲');const already=new Set(songs().map(s=>String(s.neteaseId||'')));let added=0,skipped=0,duplicate=0,errors=0,done=0;const found=[],reasons=new Map(),examples=[];const skip=(reason,title)=>{skipped++;reasons.set(reason,(reasons.get(reason)||0)+1);if(examples.length<10)examples.push((title||'未知歌曲')+'：'+reason);};for(let i=0;i<ids.length&&!importCancelled;i+=25){const batch=ids.slice(i,i+25);let details;try{details=await retryOnce(()=>songDetails(batch));}catch(e){details=[];}const map=new Map(batch.filter(id=>seed.has(id)).map(id=>[id,seed.get(id)]));for(const d of details)map.set(String(d.s.id),d);for(let k=0;k<batch.length&&!importCancelled;k+=4){await Promise.all(batch.slice(k,k+4).map(async id=>{try{if(already.has(id)){duplicate++;return;}let d=map.get(id);if(!d){const one=await retryOnce(()=>songDetails([id]));d=one.find(x=>String(x.s.id)===id);}const blocked=restriction(d?.s,d?.p);if(blocked){skip(blocked,d?.s?.name||id);return;}const resolved=await retryOnce(()=>resolveFreeTrack(d.s,d.p,true));if(!resolved.url){skip(resolved.reason,d.s.name);return;}const url=resolved.url;const song={title:String(d.s.name||'未知歌曲'),sub:(d.s.ar||d.s.artists||[]).map(a=>String(a.name||'')).join(' / ')||'未知艺术家',url,neteaseId:id,source:'netease',resolver:resolved.resolver,isCustom:true};try{const l=await api('/song/lyric',{id,lv:-1,tv:-1});if(typeof l.lrc?.lyric==='string')song.lrc=l.lrc.lyric;}catch(e){}found.push(song);already.add(id);}catch(e){errors++;}finally{done++;status('已检查 '+done+'/'+ids.length+' · 可导入 '+found.length+' · 跳过 '+skipped+' · 重复 '+duplicate+' · 接口失败 '+errors);}}));}}
 if(found.length){added=await bridge().appendSongs(found);}status((importCancelled?'已停止检查。':'导入完成。')+' 添加 '+added+' 首，跳过 '+skipped+' 首，重复 '+duplicate+' 首，接口失败 '+errors+' 首。'+(reasons.size?'\n跳过原因：\n'+[...reasons].map(([reason,n])=>reason+'：'+n+' 首').join('\n'):'')+(examples.length?'\n示例：\n'+examples.join('\n'):''));tell(added?'已导入 '+added+' 首歌曲':'没有新增可播放歌曲',added?'success':'info');}catch(e){status('导入失败：'+(e?.message||e)+'。可检查解析服务、网络或使用原直链导入。');}finally{importBusy=false;}}
function importUI(){if(!bridge()){tell('播放器尚未加载');return;}const p=panel('网易云音乐导入');p.append(el('div','lt-muted','粘贴完整单曲或歌单分享链接，自动筛选可播放歌曲并追加到现有歌单。不导入 VIP、明确受限或仅试听的音频。对于未返回音源的免费歌曲，尝试公共备用解析并检测完整时长。仅发送歌曲/歌单 ID，不发送聊天记录或网易云账号。'));const link=input('text','','粘贴网易云分享链接');p.append(link);let base;try{base=apiBase();}catch(e){base=DEFAULT_API;}const apiField=input('url',base,'HTTPS 解析服务地址');p.append(el('div','lt-muted','解析服务（Eunoia 公共中转，支持 /?url= 格式）'),apiField,button('保存解析服务',()=>{try{const u=new URL(apiField.value.trim());if(u.protocol!=='https:'||u.username||u.password)throw Error();localStorage.setItem(API_KEY,u.href.replace(/\/+$/,''));tell('已保存解析服务','success');}catch(e){tell('请输入有效 HTTPS 地址','warning');}}));
 const status=el('div','lt-muted','等待导入 · v5（主接口＋免费歌曲备用音源）');status.style.whiteSpace='pre-wrap';p.append(button('检查并全部导入',async()=>{if(importBusy){tell('已有导入任务进行中');return;}try{const u=new URL(apiField.value.trim());if(u.protocol!=='https:'||u.username||u.password)throw Error();localStorage.setItem(API_KEY,u.href.replace(/\/+$/,''));}catch(e){tell('解析服务地址无效','warning');return;}await importLink(link.value,t=>{status.textContent=t;});},'lt-primary'),button('停止检查',()=>{importCancelled=true;}),status);}
function tick(){if(!ready())return;const sid=String(SESSION_ID);if(boundSession!==sid){if(boundSession!==null&&activeId&&bridge())bridge().stop();boundSession=sid;activeId=null;openedFull=false;hidePlayer();close();}
 const t=now();for(const m of messages){const l=m.type==='listen-together'&&m.listen;if(!l||l.state!=='pending')continue;if(l.side==='user'&&t>=l.replyAt&&bridge()){resolveInvite(m,!!l.accept);}else if(t>=l.expiresAt){l.state='expired';update(m);}}
 const m=active();if(!m){if(activeId){if(bridge())bridge().stop();activeId=null;hidePlayer();}return;}const l=m.listen;if(activeId!==String(m.id)){if(!bridge())return;activeId=String(m.id);openedFull=false;const i=indexFor(l.currentSong||l.song);if(i>=0)bridge().selectIndex(i);minimize();}
 if(t>=l.nextExitAt){l.nextExitAt=t+600000;save();if(Math.random()<.05){end(m,'partner');return;}}
 if(t>=l.nextOpAt){l.nextOpAt=t+300000;save();if(bridge()&&Math.random()<.03){const a=audio(),op=pick(['next','pause','play']);if(op==='next'&&songs().length>1){bridge().next();note('对方切换了歌曲');}else if(op==='pause'&&a&&!a.paused){bridge().toggle();note('对方暂停了音乐');}else if(op==='play'&&a&&a.paused){bridge().toggle();note('对方继续播放了音乐');}}}
 refreshPlayer();
}
const style=el('style');style.textContent=`
.lt-record{display:flex!important;justify-content:flex-start;margin:8px 0}.lt-record.sent{justify-content:flex-end}.lt-card{width:min(290px,84%);box-sizing:border-box;background:var(--secondary-bg,#fff);color:var(--text-primary,#333);border:1px solid var(--border-color,#ddd);border-radius:15px;padding:13px;display:flex;flex-direction:column;gap:8px;overflow-wrap:anywhere}.lt-heading{font-size:16px}.lt-song{font-weight:600}.lt-muted{font-size:12px;color:var(--text-secondary,#777);line-height:1.5;overflow-wrap:anywhere}.lt-state{font-size:12px;color:var(--accent-color,#97798c)}.lt-note{font-size:13px;white-space:pre-wrap}.lt-btn{font:inherit;font-size:13px;color:var(--text-primary,#333);background:var(--primary-bg,#f7f7f7);border:1px solid var(--border-color,#ddd);border-radius:10px;padding:9px 12px;cursor:pointer;white-space:normal}.lt-btn:disabled{opacity:.5;cursor:default}.lt-primary{background:var(--accent-color,#98798c);color:#fff;border-color:transparent}.lt-row{display:flex;align-items:center;gap:8px;justify-content:center}.lt-head{justify-content:space-between}.lt-input{width:100%;box-sizing:border-box;min-width:0;padding:10px;border:1px solid var(--border-color,#ddd);border-radius:9px;background:var(--primary-bg,#fafafa);color:var(--text-primary,#333);font:inherit}.lt-overlay{position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.48);display:flex;align-items:center;justify-content:center;padding:14px}.lt-panel{width:min(430px,100%);max-height:85dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px;background:var(--secondary-bg,#fff);color:var(--text-primary,#333);border-radius:16px;display:flex;flex-direction:column;gap:10px}.lt-list{display:flex;flex-direction:column;gap:6px}.lt-bank-row{display:flex;gap:5px;align-items:center}.lt-bank-row .lt-input{flex:1}.lt-bank-row button{flex-shrink:0;padding:7px}.lt-song-btn{text-align:left}.lt-screen{position:fixed;inset:0;z-index:100001;overflow:auto;box-sizing:border-box;background:linear-gradient(155deg,#292631,#45404e);color:#fff;display:flex;flex-direction:column;align-items:center;gap:10px;padding:max(14px,env(safe-area-inset-top)) 22px max(22px,env(safe-area-inset-bottom));font-family:var(--font-family,system-ui)}.lt-screen .lt-head,.lt-screen .lt-input,.lt-screen .lt-row{width:100%;max-width:420px}.lt-screen .lt-btn{background:#ffffff14;border:1px solid #ffffff40;color:#fff}.lt-screen .lt-muted{color:#ddd3df;text-align:center}.lt-art{width:min(50vw,31dvh,225px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;background:repeating-radial-gradient(circle,#26232c 0px,#26232c 5px,#302d37 6px,#222029 8px);box-shadow:0 10px 40px #0007;flex-shrink:0}.lt-disc{width:48%;aspect-ratio:1;display:grid;place-items:center;background:linear-gradient(140deg,#c59cab,#756f98);border-radius:50%;font-size:35px}.lt-full-title{font-size:21px;font-weight:600;text-align:center}.lt-avatars{display:flex;align-items:center;gap:16px}.lt-avatar{width:42px;height:42px;display:grid;place-items:center;background:#ad8d9e;border-radius:50%;overflow:hidden;color:white}.lt-avatar img{width:100%;height:100%;object-fit:cover}.lt-lyrics{height:88px;overflow:hidden;text-align:center;display:flex;flex-direction:column;justify-content:center;gap:3px;width:100%;flex-shrink:0}.lt-lyric-active{color:#fff;font-weight:600;font-size:14px}.lt-controls .lt-btn{min-width:72px}.lt-mini{position:fixed;z-index:9998;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;border:1px solid var(--border-color,#ddd);border-radius:12px;background:var(--secondary-bg,#fff);color:var(--text-primary,#333);padding:7px;box-shadow:0 3px 18px #0002}.lt-mini-text{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;cursor:pointer}.lt-mini .lt-btn{padding:6px 8px}.lt-screen input[type=range]{padding:0;accent-color:#d5a8bc;}
`;document.head.append(style);
window.ListenTogether={open,render,maybeAuto,onTrackChange,onTrackStarted,refreshNetease,importUI,parseShare,parseLyrics,refreshPlayer};
const a=audio();if(a){a.addEventListener('playing',onTrackStarted);a.addEventListener('timeupdate',refreshPlayer);a.addEventListener('pause',refreshPlayer);a.addEventListener('error',()=>{lastError='音频加载失败';refreshPlayer();});}
setInterval(()=>{try{tick();}catch(e){console.warn('[一起听歌]',e);}},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)try{tick();}catch(e){}});
})();