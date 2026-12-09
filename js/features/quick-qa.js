/* Quick QA: local, session-scoped game. No external requests. */
(function () {
'use strict';
const BUILTINS = [{"id":"builtin-0-0","category":"暧昧与恋爱","question":"如果现在见面，你最想做什么？","options":["拥抱","牵手散步","一起吃饭","安静待着"]},{"id":"builtin-0-1","category":"暧昧与恋爱","question":"你最喜欢哪种称呼？","options":["名字","昵称","宝贝","专属称呼"]},{"id":"builtin-0-2","category":"暧昧与恋爱","question":"约会最想去哪里？","options":["海边","咖啡馆","游乐园","在家"]},{"id":"builtin-0-3","category":"暧昧与恋爱","question":"你喜欢怎样收到想念？","options":["一句消息","一通电话","一封信","一张照片"]},{"id":"builtin-0-4","category":"暧昧与恋爱","question":"牵手时喜欢哪种方式？","options":["十指相扣","轻轻牵着","挽着手臂","随心就好"]},{"id":"builtin-0-5","category":"暧昧与恋爱","question":"你喜欢早安还是晚安？","options":["早安","晚安","都喜欢","想起就说"]},{"id":"builtin-0-6","category":"暧昧与恋爱","question":"我们的纪念日想怎么过？","options":["吃顿饭","交换礼物","出去旅行","一起聊天"]},{"id":"builtin-0-7","category":"暧昧与恋爱","question":"你觉得最浪漫的礼物是什么？","options":["手写信","鲜花","一起拍的照片","亲手做的东西"]},{"id":"builtin-0-8","category":"暧昧与恋爱","question":"想念我时你希望我做什么？","options":["主动找你","说想你","陪你聊天","等你来找我"]},{"id":"builtin-0-9","category":"暧昧与恋爱","question":"如果一起看电影，你会选？","options":["爱情片","喜剧片","悬疑片","随便都好"]},{"id":"builtin-0-10","category":"暧昧与恋爱","question":"你比较喜欢哪种拥抱？","options":["见面时","分别时","难过时","突然的拥抱"]},{"id":"builtin-0-11","category":"暧昧与恋爱","question":"你最喜欢什么时候收到我的消息？","options":["刚醒来","午休时","睡觉前","任何时候"]},{"id":"builtin-0-12","category":"暧昧与恋爱","question":"想和我一起做哪件小事？","options":["做饭","逛超市","听音乐","散步"]},{"id":"builtin-0-13","category":"暧昧与恋爱","question":"喜欢什么样的约会节奏？","options":["提前计划","随兴出门","慢慢走","宅在家里"]},{"id":"builtin-0-14","category":"暧昧与恋爱","question":"你喜欢怎样的表白？","options":["直截了当","悄悄写信","用行动表达","自然说出口"]},{"id":"builtin-0-15","category":"暧昧与恋爱","question":"我们一起拍照，你会选什么姿势？","options":["比心","牵手","靠在一起","抓拍"]},{"id":"builtin-0-16","category":"暧昧与恋爱","question":"你觉得最甜蜜的瞬间是什么？","options":["被惦记","被理解","被夸奖","被陪伴"]},{"id":"builtin-0-17","category":"暧昧与恋爱","question":"如果送我一朵花，你会选？","options":["玫瑰","向日葵","雏菊","随手摘的小花"]},{"id":"builtin-0-18","category":"暧昧与恋爱","question":"你希望我怎么回应你的撒娇？","options":["夸夸你","哄哄你","陪你闹","认真听你说"]},{"id":"builtin-0-19","category":"暧昧与恋爱","question":"喜欢怎样结束一天？","options":["互道晚安","分享今日趣事","一起听歌","安静陪伴"]},{"id":"builtin-1-0","category":"日常生活","question":"早餐更喜欢吃什么？","options":["面包","粥","包子","不固定"]},{"id":"builtin-1-1","category":"日常生活","question":"周末最想做什么？","options":["睡懒觉","逛街","看书","出去玩"]},{"id":"builtin-1-2","category":"日常生活","question":"雨天更适合做什么？","options":["听雨","看电影","喝热饮","睡觉"]},{"id":"builtin-1-3","category":"日常生活","question":"最喜欢哪种饮料？","options":["奶茶","咖啡","果汁","白开水"]},{"id":"builtin-1-4","category":"日常生活","question":"喜欢什么季节？","options":["春天","夏天","秋天","冬天"]},{"id":"builtin-1-5","category":"日常生活","question":"晚饭想吃哪一类？","options":["火锅","面食","米饭","小吃"]},{"id":"builtin-1-6","category":"日常生活","question":"休息时更喜欢？","options":["听歌","游戏","阅读","发呆"]},{"id":"builtin-1-7","category":"日常生活","question":"旅行喜欢怎样出发？","options":["坐火车","坐飞机","自驾","慢慢走"]},{"id":"builtin-1-8","category":"日常生活","question":"喜欢哪种天气？","options":["晴天","阴天","雨天","雪天"]},{"id":"builtin-1-9","category":"日常生活","question":"房间里最想添什么？","options":["绿植","小夜灯","软垫","书架"]},{"id":"builtin-1-10","category":"日常生活","question":"如果今天放假，你会？","options":["补觉","出门","做喜欢的事","什么也不做"]},{"id":"builtin-1-11","category":"日常生活","question":"最喜欢一天中的哪个时段？","options":["清晨","中午","傍晚","深夜"]},{"id":"builtin-1-12","category":"日常生活","question":"甜品会选什么？","options":["蛋糕","冰淇淋","布丁","水果"]},{"id":"builtin-1-13","category":"日常生活","question":"喜欢在哪里散步？","options":["公园","河边","街道","小区"]},{"id":"builtin-1-14","category":"日常生活","question":"最喜欢哪类音乐？","options":["流行","古典","摇滚","轻音乐"]},{"id":"builtin-1-15","category":"日常生活","question":"一起做饭时你想负责？","options":["切菜","掌勺","摆盘","洗碗"]},{"id":"builtin-1-16","category":"日常生活","question":"看书更喜欢什么形式？","options":["纸质书","电子书","听书","都可以"]},{"id":"builtin-1-17","category":"日常生活","question":"下班或放学后想做什么？","options":["吃饭","休息","运动","聊天"]},{"id":"builtin-1-18","category":"日常生活","question":"逛街更容易被什么吸引？","options":["衣服","小饰品","美食","书店"]},{"id":"builtin-1-19","category":"日常生活","question":"理想的睡前活动是？","options":["看书","听音乐","聊天","直接睡觉"]},{"id":"builtin-2-0","category":"情感与关系","question":"难过时希望我怎样陪你？","options":["听你说","抱抱你","给你空间","一起找办法"]},{"id":"builtin-2-1","category":"情感与关系","question":"发生误会时最希望？","options":["立刻说清","冷静后谈","先安慰彼此","写下来慢慢聊"]},{"id":"builtin-2-2","category":"情感与关系","question":"什么最能让你感到被理解？","options":["认真倾听","记住细节","尊重选择","主动关心"]},{"id":"builtin-2-3","category":"情感与关系","question":"你更看重关系里的什么？","options":["信任","坦诚","陪伴","独立"]},{"id":"builtin-2-4","category":"情感与关系","question":"心情不好时想收到？","options":["安慰","有趣的事","一句关心","安静的陪伴"]},{"id":"builtin-2-5","category":"情感与关系","question":"如果我们意见不同，你希望？","options":["各自表达","找共同点","暂时搁置","一起想新办法"]},{"id":"builtin-2-6","category":"情感与关系","question":"你更喜欢怎样被夸奖？","options":["具体夸奖","简单直接","悄悄表达","实际行动"]},{"id":"builtin-2-7","category":"情感与关系","question":"怎样的联系频率最舒服？","options":["每天聊","有空就聊","需要时聊","按彼此节奏"]},{"id":"builtin-2-8","category":"情感与关系","question":"你需要独处时希望我？","options":["给你空间","偶尔问候","等你联系","先问你需要什么"]},{"id":"builtin-2-9","category":"情感与关系","question":"遇到压力时更需要？","options":["建议","倾听","鼓励","休息"]},{"id":"builtin-2-10","category":"情感与关系","question":"你觉得道歉最重要的是？","options":["真诚","承认错误","具体改进","给彼此时间"]},{"id":"builtin-2-11","category":"情感与关系","question":"你喜欢如何分享好消息？","options":["第一时间说","见面再说","发照片","慢慢讲"]},{"id":"builtin-2-12","category":"情感与关系","question":"如果我忙碌，你希望我？","options":["提前告诉你","忙完再聊","偶尔报平安","按自己节奏"]},{"id":"builtin-2-13","category":"情感与关系","question":"你更喜欢什么样的承诺？","options":["小事做到","明确约定","长期计划","顺其自然"]},{"id":"builtin-2-14","category":"情感与关系","question":"关系中最需要保留什么？","options":["个人空间","自己的兴趣","朋友","坦诚交流"]},{"id":"builtin-2-15","category":"情感与关系","question":"当你犹豫时希望我？","options":["帮你分析","鼓励你决定","给你时间","陪你试试"]},{"id":"builtin-2-16","category":"情感与关系","question":"我们一起完成一件事后想？","options":["庆祝一下","拍照纪念","休息","聊聊感受"]},{"id":"builtin-2-17","category":"情感与关系","question":"你更喜欢哪种关心？","options":["问候","实用帮助","记住喜好","陪伴"]},{"id":"builtin-2-18","category":"情感与关系","question":"什么最容易让你感到安心？","options":["清楚的沟通","稳定的联系","尊重界限","实际行动"]},{"id":"builtin-2-19","category":"情感与关系","question":"如果今天很累，你想怎样交流？","options":["简单说几句","听对方说","晚点再聊","先好好休息"]},{"id":"builtin-3-0","category":"关于彼此的了解","question":"你觉得我更像什么动物？","options":["猫","狗","兔子","狐狸"]},{"id":"builtin-3-1","category":"关于彼此的了解","question":"你觉得我最可能喜欢什么颜色？","options":["粉色","蓝色","绿色","白色"]},{"id":"builtin-3-2","category":"关于彼此的了解","question":"你觉得我们谁更擅长计划？","options":["我","你","都擅长","都随性"]},{"id":"builtin-3-3","category":"关于彼此的了解","question":"你认为我更喜欢什么礼物？","options":["实用物品","手工礼物","美食","惊喜体验"]},{"id":"builtin-3-4","category":"关于彼此的了解","question":"你觉得我遇到难题时会？","options":["自己研究","找人讨论","先休息","立即尝试"]},{"id":"builtin-3-5","category":"关于彼此的了解","question":"你觉得我更喜欢什么旅行？","options":["城市","自然","历史景点","海边"]},{"id":"builtin-3-6","category":"关于彼此的了解","question":"你认为我会更喜欢哪种宠物？","options":["猫","狗","小鸟","不养"]},{"id":"builtin-3-7","category":"关于彼此的了解","question":"你觉得我们的共同爱好可能是？","options":["音乐","电影","美食","聊天"]},{"id":"builtin-3-8","category":"关于彼此的了解","question":"你觉得我最擅长做什么？","options":["计划","表达","观察","创造"]},{"id":"builtin-3-9","category":"关于彼此的了解","question":"你觉得我更喜欢早起还是熬夜？","options":["早起","熬夜","看情况","都不喜欢"]},{"id":"builtin-3-10","category":"关于彼此的了解","question":"你认为我喜欢什么样的天气？","options":["晴天","阴天","雨天","雪天"]},{"id":"builtin-3-11","category":"关于彼此的了解","question":"你觉得我收到惊喜时会？","options":["开心笑","害羞","认真道谢","惊讶发呆"]},{"id":"builtin-3-12","category":"关于彼此的了解","question":"你觉得我更喜欢哪种故事？","options":["爱情","冒险","历史","悬疑"]},{"id":"builtin-3-13","category":"关于彼此的了解","question":"你觉得我最可能收藏什么？","options":["照片","书","小饰品","聊天记录"]},{"id":"builtin-3-14","category":"关于彼此的了解","question":"你觉得我喜欢怎样的环境？","options":["安静","热闹","温馨","开阔"]},{"id":"builtin-3-15","category":"关于彼此的了解","question":"你觉得我会选择哪种休息方式？","options":["睡觉","散步","听歌","玩手机"]},{"id":"builtin-3-16","category":"关于彼此的了解","question":"你认为我更在意什么？","options":["细节","效率","创意","情绪"]},{"id":"builtin-3-17","category":"关于彼此的了解","question":"你觉得我更喜欢哪类甜品？","options":["蛋糕","冰淇淋","布丁","水果"]},{"id":"builtin-3-18","category":"关于彼此的了解","question":"你觉得我们最适合一起做什么？","options":["学习","旅行","做饭","看电影"]},{"id":"builtin-3-19","category":"关于彼此的了解","question":"你觉得我更像哪个季节？","options":["春","夏","秋","冬"]},{"id":"builtin-4-0","category":"假设性问题","question":"如果有一天可以瞬移，你想去哪？","options":["海边","山里","喜欢的城市","我身边"]},{"id":"builtin-4-1","category":"假设性问题","question":"如果我们开一家店，你想开？","options":["书店","咖啡店","花店","甜品店"]},{"id":"builtin-4-2","category":"假设性问题","question":"如果可以选一种超能力，你会选？","options":["瞬移","飞行","隐身","时间暂停"]},{"id":"builtin-4-3","category":"假设性问题","question":"如果一起去旅行一周，你想？","options":["看海","看雪","逛古城","住民宿"]},{"id":"builtin-4-4","category":"假设性问题","question":"如果只能带一件物品去旅行，会带？","options":["手机","相机","书","笔记本"]},{"id":"builtin-4-5","category":"假设性问题","question":"如果可以住在电影世界里，会选？","options":["奇幻世界","童话世界","科幻世界","日常故事"]},{"id":"builtin-4-6","category":"假设性问题","question":"如果我们养一只宠物，你会选？","options":["猫","狗","兔子","仓鼠"]},{"id":"builtin-4-7","category":"假设性问题","question":"如果有一整个下午，你想一起？","options":["野餐","画画","做甜点","逛博物馆"]},{"id":"builtin-4-8","category":"假设性问题","question":"如果交换一天的生活，你最想体验？","options":["日常习惯","兴趣爱好","工作学习","休息方式"]},{"id":"builtin-4-9","category":"假设性问题","question":"如果写一本关于我们的书，会是什么类型？","options":["日记","小说","诗集","漫画"]},{"id":"builtin-4-10","category":"假设性问题","question":"如果能回到过去看一件事，你想看？","options":["自己的童年","重要历史事件","初次相遇","某次旅行"]},{"id":"builtin-4-11","category":"假设性问题","question":"如果一起搭帐篷，你想在哪？","options":["山间","海滩","湖畔","草原"]},{"id":"builtin-4-12","category":"假设性问题","question":"如果只能留下一张合照，你会选？","options":["第一次见面","开心时刻","旅行照片","随手拍"]},{"id":"builtin-4-13","category":"假设性问题","question":"如果可以给今天取个名字，你会选？","options":["温柔的一天","忙碌的一天","幸运的一天","平凡的一天"]},{"id":"builtin-4-14","category":"假设性问题","question":"如果我们有秘密基地，你想布置成？","options":["图书角","花园","小木屋","星空房"]},{"id":"builtin-4-15","category":"假设性问题","question":"如果突然收到假期，你想去？","options":["日本海边","欧洲小镇","国内古城","留在家里"]},{"id":"builtin-4-16","category":"假设性问题","question":"如果一起做一个手工，会选？","options":["陶艺","拼图","编织","画画"]},{"id":"builtin-4-17","category":"假设性问题","question":"如果可以听见一种自然声音，你会选？","options":["海浪","雨声","风声","鸟鸣"]},{"id":"builtin-4-18","category":"假设性问题","question":"如果有一颗许愿星，你会许什么愿？","options":["健康","快乐","实现目标","珍惜相处"]},{"id":"builtin-4-19","category":"假设性问题","question":"如果明天有一场特别的约会，你希望？","options":["一起吃早餐","漫步到天黑","做从未做过的事","按平常节奏过"]}];
const CATS = ["暧昧与恋爱","日常生活","情感与关系","关于彼此的了解","假设性问题"];
const REFUSALS = ['本问题暂不予答复。','对此问题保留回答权利。','该事项目前不便公开。','这个问题保密。','不告诉你啦！','哼，先欠你一个答案。','才不要说呢。','让我偷偷藏起来吧。','这个问题让我有一点难过。','我现在还没有准备好回答。','今天不太想谈这个。','可以换一个问题吗？','让我再想一想吧。','这个答案暂时只留给自己。'];
const pick = a => a[Math.floor(Math.random()*a.length)];
const enabled = () => typeof settings !== 'undefined' && settings.quickQAEnabled === true;
const ready = () => typeof SESSION_ID !== 'undefined' && !!SESSION_ID && typeof settings !== 'undefined' && typeof messages !== 'undefined';
const notify = (s,t='info') => { if(typeof showNotification==='function') showNotification(s,t,2600); };
const store = () => { if(typeof throttledSaveData==='function') throttledSaveData(); };
const bank = () => Array.isArray(settings.quickQABank) ? settings.quickQABank : BUILTINS;
const pending = () => messages.find(m=>m.type==='quick-qa' && m.qa && m.qa.state==='pending');
const find = id => messages.find(m=>m.type==='quick-qa' && String(m.id)===String(id) && m.qa);
const valid = q => q && typeof q.question==='string' && q.question.trim() && Array.isArray(q.options) && q.options.length>=2 && q.options.length<=10 && q.options.every(o=>typeof o==='string'&&o.trim());
let seq=0, modal=null, filter='全部';
function node(tag,cls,txt){ const e=document.createElement(tag); if(cls)e.className=cls; if(txt!==undefined)e.textContent=txt; return e; }
function btn(text,action,cls=''){ const e=node('button','qqa-btn '+cls,text);e.type='button';e.onclick=action;return e; }
function plan(now,deadline,options){
    const r=Math.random(); const duration=deadline-now;
    if(r<.80) return {state:'answered',at:now+Math.round(Math.min(duration-1000,2000+Math.random()*(duration-3000))),answer:Math.floor(Math.random()*options.length)};
    if(r<.90) return {state:'late',at:deadline+1000+Math.round(Math.random()*19000),answer:Math.floor(Math.random()*options.length)};
    if(r<.95) return {state:'timeout',at:deadline};
    return {state:'refused',at:now+1000+Math.round(Math.random()*Math.min(8000,duration-2000)),reason:pick(REFUSALS)};
}
function start(direction,q){
    if(!ready()||!enabled()){notify('快问快答已关闭，请在设置中开启');return false;}
    tick();
    if(pending()){notify('请先结束上一道快问快答');return false;}
    if(!valid(q)){notify('请填写题目及2—10个有效选项','warning');return false;}
    const now=Date.now(), seconds=30+Math.floor(Math.random()*91), deadline=now+seconds*1000;
    const qa={direction,question:q.question.trim(),options:q.options.map(s=>s.trim()),createdAt:now,deadline,seconds,state:'pending'};
    if(direction==='user')qa.plan=plan(now,deadline,qa.options);
    let id=now+(++seq%1000); while(messages.some(m=>String(m.id)===String(id)))id++;
    addMessage({id,sender:direction==='user'?'user':(settings.partnerName||'对方'),text:'[快问快答]',timestamp:new Date(now),status:direction==='user'?'read':'received',favorited:false,type:'quick-qa',qa});
    store();close();return true;
}
function askPartner(){
    if(!ready()||!enabled()){notify('请先开启快问快答');return;}
    const pool=bank().filter(valid);
    if(!pool.length){notify('题库为空，请先添加题目','warning');return;}
    start('partner',pick(pool));
}
function maybeAuto(roundIds){
    if(!ready()||!enabled()||modal||window._companionSilentTrigger||!Array.isArray(roundIds)||!roundIds.length||pending())return;
    if(!messages.some(m=>m.sender==='user'&&m.type==='normal'&&roundIds.includes(m.id)))return;
    if(Math.random()<.10){const pool=bank().filter(valid);if(pool.length)start('partner',pick(pool));}
}
function finish(m,state,answer,reason,at=Date.now()){
    if(!m||!m.qa||m.qa.state!=='pending')return;
    Object.assign(m.qa,{state,answer,reason,answeredAt:at});delete m.qa.plan;
    store();refresh(m);
}
function respond(id,action,index){
    if(!ready()||!enabled())return;
    const m=find(id);if(!m||m.qa.state!=='pending'||m.qa.direction!=='partner')return;
    if(action==='answer'&&Number.isInteger(index)&&index>=0&&index<m.qa.options.length)finish(m,Date.now()>=m.qa.deadline?'late':'answered',index);
    else if(action==='refuse')finish(m,'refused',null,'我不想回答这个问题');
    else if(action==='timeout'&&Date.now()>=m.qa.deadline)finish(m,'timeout');
}
function timeLabel(q,now){
    if(q.state!=='pending')return '';
    const left=Math.max(0,Math.ceil((q.deadline-now)/1000));
    return left?String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0'):'已超时';
}
function card(m){
    const q=m.qa, now=Date.now();
    const wrap=node('div','qqa-card');wrap.dataset.qaId=String(m.id);
    const header=node('div','qqa-head');header.append(node('strong','','快问快答'),node('span','qqa-timer',timeLabel(q,now)));wrap.append(header);
    wrap.append(node('div','qqa-muted',q.direction==='user'?'我向'+(settings.partnerName||'对方')+'提问':(settings.partnerName||'对方')+'向我提问'));
    wrap.append(node('div','qqa-question',q.question));
    const isUserTurn=q.direction==='partner'&&q.state==='pending'&&enabled();
    q.options.forEach((o,i)=>{
        const chosen=(q.state==='answered'||q.state==='late')&&q.answer===i;
        const e=btn(String.fromCharCode(65+i)+'. '+o,()=>respond(m.id,'answer',i),'qqa-option'+(chosen?' qqa-chosen':''));
        e.disabled=!isUserTurn;
        if(chosen)e.append(node('span','qqa-mark',' ✓'));
        wrap.append(e);
    });
    const label={answered:'已回答',late:'超时后回答',timeout:'超时未回答',refused:'拒绝回答',cancelled:'功能关闭，本轮结束'}[q.state];
    if(q.state==='pending'){
        const expired=now>=q.deadline;
        wrap.append(node('div','qqa-muted qqa-status',q.direction==='user'?(expired?'已超时，等待对方回应':'等待对方回答'):(expired?'已超时，仍可继续作答':'请选择一个答案')));
        if(isUserTurn){const actions=node('div','qqa-actions');actions.append(btn('不想回答',()=>respond(m.id,'refuse')));if(expired)actions.append(btn('结束，不回答',()=>respond(m.id,'timeout')));wrap.append(actions);}
    }else{wrap.append(node('div','qqa-result',label||'已结束'));if(q.reason)wrap.append(node('div','qqa-muted',q.reason));}
    wrap.append(node('div','qqa-muted qqa-foot',new Date(m.timestamp).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+' · 限时 '+q.seconds+' 秒'));
    return wrap;
}
function render(m){
    const wrap=node('div','message-wrapper '+(m.sender==='user'?'sent':'received')+' qqa-wrapper');wrap.dataset.id=String(m.id);wrap.dataset.msgId=String(m.id);wrap.append(card(m));return wrap;
}
function refresh(m){
    document.querySelectorAll('.qqa-card').forEach(el=>{if(el.dataset.qaId===String(m.id))el.replaceWith(card(m));});
}
function tick(){
    if(!ready())return;
    const now=Date.now();
    // Only pending games need processing. Absolute timestamps recover after refresh.
    for(const m of messages){const q=m.type==='quick-qa'&&m.qa;if(!q||q.state!=='pending')continue;
        if(!enabled()){finish(m,'cancelled');continue;}
        if(q.direction==='user'&&q.plan&&now>=q.plan.at){const p=q.plan;finish(m,p.state,p.answer,p.reason,p.at);}
    }
    document.querySelectorAll('.qqa-card').forEach(el=>{
        const m=find(el.dataset.qaId);if(!m||m.qa.state!=='pending')return;
        const timer=el.querySelector('.qqa-timer');if(!timer)return;
        const label=timeLabel(m.qa,now);if(label==='已超时'&&timer.textContent!==label)refresh(m);else timer.textContent=label;
    });
}
function syncSwitch(){
    const el=document.getElementById('quick-qa-toggle');if(el){el.classList.toggle('active',enabled());el.setAttribute('aria-checked',String(enabled()));}
}
function setEnabled(on){
    if(!ready())return;
    settings.quickQAEnabled=!!on;syncSwitch();
    if(!on){const m=pending();if(m)finish(m,'cancelled');}
    store();notify('快问快答已'+(on?'开启':'关闭'),'success');
}
function close(){if(modal){modal.remove();modal=null;}}
function panel(title){
    close();modal=node('div','qqa-overlay');
    const p=node('section','qqa-panel');p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');
    const head=node('div','qqa-head');head.append(node('strong','',title),btn('关闭',close));p.append(head);modal.append(p);
    modal.addEventListener('click',e=>{if(e.target===modal)close();});document.body.append(modal);return p;
}
function menu(){
    if(!ready()){notify('聊天数据尚未加载，请稍后再打开');return;}
    const p=panel('快问快答');
    const toggle=btn(enabled()?'关闭快问快答':'开启快问快答',()=>{setEnabled(!enabled());menu();},'qqa-secondary');p.append(toggle);
    const active=pending();
    if(active)p.append(node('div','qqa-muted','当前有一道问题尚未结束，请在聊天记录中查看。'));
    const mine=btn('我来出题',()=>editor(null,false),'qqa-primary'), theirs=btn('让她出题',askPartner,'qqa-primary');mine.disabled=theirs.disabled=!enabled()||!!active;
    p.append(mine,theirs,btn('管理题库（'+bank().length+' 道）',bankUI));
}
function field(text,value,max){
    const label=node('label','qqa-field',text), input=node('input','qqa-input');input.type='text';input.value=value||'';input.maxLength=max;label.append(input);return [label,input];
}
function editor(q,forBank){
    const p=panel(forBank?(q?'编辑题目':'新增题目'):'我来出题');
    const [ql,qi]=field('问题',q?.question,200);p.append(ql);
    let category=q?.category||CATS[0];
    if(forBank){const sel=node('select','qqa-input');for(const c of CATS){const opt=node('option','',c);opt.value=c;sel.append(opt);}sel.value=category;sel.onchange=()=>category=sel.value;p.append(sel);}
    const opts=node('div','qqa-edit-options');p.append(opts);const inputs=[];
    function renumber(){Array.from(opts.children).forEach((el,i)=>{el.querySelector('span').textContent=String.fromCharCode(65+i)+'.';el.querySelector('button').disabled=inputs.length<=2;});add.disabled=inputs.length>=10;}
    function addOpt(v=''){if(inputs.length>=10)return;const row=node('div','qqa-edit-row'), label=node('span','',''), input=node('input','qqa-input');input.type='text';input.maxLength=120;input.value=v;const del=btn('删除',()=>{if(inputs.length<=2)return;inputs.splice(inputs.indexOf(input),1);row.remove();renumber();});inputs.push(input);row.append(label,input,del);opts.append(row);renumber();}
    const add=btn('+ 添加选项',()=>addOpt());p.append(add);(q?.options||['','']).forEach(addOpt);
    p.append(btn(forBank?'保存题目':'发出问题',()=>{
        const draft={id:q?.id||'custom-'+Date.now()+'-'+(++seq),category,question:qi.value.trim(),options:inputs.map(e=>e.value.trim())};
        if(!valid(draft)||new Set(draft.options).size!==draft.options.length){notify('请填写完整的问题和2—10个不同选项','warning');return;}
        if(forBank){const b=bank().slice();const idx=b.findIndex(x=>x.id===draft.id);if(idx>=0)b[idx]=draft;else b.push(draft);settings.quickQABank=b;store();bankUI();}
        else start('user',draft);
    },'qqa-primary'),btn('返回',forBank?bankUI:menu));
}
function bankUI(){
    const p=panel('快问快答题库');const sel=node('select','qqa-input');for(const c of ['全部',...CATS]){const o=node('option','',c);o.value=c;sel.append(o);}sel.value=filter;sel.onchange=()=>{filter=sel.value;bankUI();};p.append(sel,btn('+ 新增题目',()=>editor(null,true),'qqa-primary'));
    const search=node('input','qqa-input');search.placeholder='搜索题目或选项';p.append(search);const list=node('div','qqa-bank-list');p.append(list);
    const draw=()=>{list.replaceChildren();const s=search.value.trim().toLowerCase();const rows=bank().filter(q=>valid(q)&&(filter==='全部'||q.category===filter)&&(!s||(q.question+' '+q.options.join(' ')).toLowerCase().includes(s)));list.append(node('div','qqa-muted',rows.length+' 道题目'));
        for(const q of rows){const item=node('div','qqa-bank-item');item.append(node('strong','',q.question),node('div','qqa-muted',q.options.join(' · ')));const a=node('div','qqa-actions');a.append(btn('编辑',()=>editor(q,true)),btn('删除',()=>{if(!confirm('删除这道题目？'))return;settings.quickQABank=bank().filter(x=>x.id!==q.id);store();draw();}));item.append(a);list.append(item);}};
    search.oninput=draw;draw();p.append(btn('恢复内置100题',()=>{if(!confirm('恢复内置100题将替换当前题库（含自定义题目），确定吗？'))return;settings.quickQABank=BUILTINS.map(q=>({...q,options:q.options.slice()}));store();bankUI();}),btn('返回',menu));
}
const style=node('style');style.textContent=`
.qqa-wrapper{margin:8px 0;display:flex!important;align-items:flex-start;justify-content:flex-start;}
.qqa-wrapper.sent{justify-content:flex-end;}.qqa-card{box-sizing:border-box;width:min(290px,84%);padding:13px;border:1px solid var(--border-color,#ddd);border-radius:15px;background:var(--secondary-bg,#fff);color:var(--text-primary,#333);display:flex;flex-direction:column;gap:8px;font-size:13px;overflow-wrap:anywhere;box-shadow:0 2px 10px rgba(0,0,0,.06);}
.qqa-head{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:15px;}.qqa-timer{color:var(--accent-color,#b47a8b);font-variant-numeric:tabular-nums;font-size:13px;}.qqa-muted{font-size:11px;color:var(--text-secondary,#777);line-height:1.5;}.qqa-question{font-size:15px;font-weight:600;white-space:pre-wrap;}.qqa-btn{font:inherit;border:1px solid var(--border-color,#ddd);background:var(--primary-bg,#f7f7f7);color:var(--text-primary,#333);border-radius:9px;padding:8px 11px;cursor:pointer;white-space:normal;overflow-wrap:anywhere;}.qqa-btn:disabled{cursor:default;opacity:.55;}.qqa-option{text-align:left;width:100%;}.qqa-option:disabled{opacity:1;}.qqa-chosen{border:2px solid var(--accent-color,#b47a8b);font-weight:600;}.qqa-mark,.qqa-result{color:var(--accent-color,#b47a8b);font-weight:600;}.qqa-actions{display:flex;flex-wrap:wrap;gap:6px;}.qqa-foot{border-top:1px solid var(--border-color,#ddd);padding-top:6px;}.qqa-overlay{position:fixed;inset:0;background:rgba(0,0,0,.48);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px;}.qqa-panel{box-sizing:border-box;width:min(420px,100%);max-height:85dvh;overflow:auto;overscroll-behavior:contain;background:var(--secondary-bg,#fff);color:var(--text-primary,#333);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px;font-size:14px;}.qqa-primary{background:var(--accent-color,#b47a8b);color:#fff;border-color:transparent;}.qqa-secondary{font-size:12px;}.qqa-input{box-sizing:border-box;min-width:0;width:100%;padding:9px 10px;border-radius:8px;border:1px solid var(--border-color,#ddd);background:var(--primary-bg,#fafafa);color:var(--text-primary,#333);font:inherit;}.qqa-field{display:flex;flex-direction:column;gap:5px;}.qqa-edit-options,.qqa-bank-list{display:flex;flex-direction:column;gap:7px;}.qqa-edit-row{display:flex;align-items:center;gap:6px;}.qqa-edit-row .qqa-input{flex:1;}.qqa-edit-row .qqa-btn{flex-shrink:0;font-size:11px;}.qqa-bank-item{display:flex;flex-direction:column;gap:6px;border:1px solid var(--border-color,#ddd);border-radius:10px;padding:10px;overflow-wrap:anywhere;}
`;document.head.append(style);
window.QuickQA={render,maybeAuto,open:menu,syncSwitch};
function registerMenu() {
    if(window.MoreMenu && typeof window.MoreMenu.registerItem==='function') {
        window.MoreMenu.registerItem('qa',{ready:true,action:menu});
    }
}
try { registerMenu(); } catch(e) { console.warn('[快问快答] 菜单注册将在页面就绪后重试',e); }
document.addEventListener('DOMContentLoaded',()=>{try{registerMenu();syncSwitch();}catch(e){console.warn('[快问快答] 菜单初始化',e);}});
const sw=document.getElementById('quick-qa-toggle');if(sw){sw.addEventListener('click',()=>setEnabled(!enabled()));sw.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setEnabled(!enabled());}});}
setInterval(()=>{try{tick();}catch(e){console.warn('[快问快答] tick',e);}},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
})();