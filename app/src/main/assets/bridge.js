(function(){
 if(window.__feiyuInstalled || !window.FeiyuBridge) return;
 window.__feiyuInstalled=true;
 const post=(o)=>{try{window.FeiyuBridge.postMessage(JSON.stringify(o));}catch(e){}};
 const text=(s,n=1000)=>String(s??'').slice(0,n);
 const preview=(m)=>{
   const kind=m?.content_type||'text';
   if(kind==='text'||kind==='card')return text(m?.text||'新消息');
   const names={image:'[图片]',sticker:'[表情包]',voice:'[语音]',redpacket:'[红包]',poke:'[拍一拍]',call:'[通话]',question:'[提问]'};
   return names[kind]||'[新消息]';
 };
 function send(name,body,avatar){
   post({type:'notification',name:text(name||'对方',80),body:text(body||'新消息'),avatar:typeof avatar==='string'&&avatar.startsWith('data:image/')&&avatar.length<160000?avatar:''});
 }
 if(location.pathname.startsWith('/eunoia/')){
   window.addEventListener('eunoia:new_messages',e=>{
     const d=e.detail||{},ms=(d.messages||[]).filter(m=>m.sender==='contact');
     if(!ms.length)return;
     for(const m of ms)send(d.name||'对方',preview(m),d.avatar);
   });
 } else if(location.pathname.startsWith('/chat/')){
   const avatar=()=>{
      const el=document.querySelector('#partner-avatar img');
      if(!el)return '';
      try{
         if(el.complete && el.naturalWidth){
            const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
            const ctx=canvas.getContext('2d');ctx.drawImage(el,0,0,96,96);
            return canvas.toDataURL('image/jpeg',0.72);
         }
      }catch(e){}
      return el.src||'';
   };
   function hook(){
      const old=window._sendPartnerNotification;
      if(typeof old!=='function'||old.__feiyuWrapped)return;
      function wrapped(name,body){
         send(name,body,avatar());
         try{return old.apply(this,arguments);}catch(e){}
      }
      wrapped.__feiyuWrapped=true;window._sendPartnerNotification=wrapped;
   }
   hook();setInterval(hook,500);
   window.addEventListener('load',hook,{once:true});
 }
 // Native save dialog for the two websites' generated local backup files.
 async function download(url,name){
   try{
     const blob=await (await fetch(url)).blob();
     if(blob.size>100*1024*1024){post({type:'error',body:'备份文件超过100MB，请分批导出'});return;}
     const id=Date.now().toString(36)+Math.random().toString(36).slice(2);
     post({type:'exportStart',id,name:text(name||'backup.json',180),mime:blob.type||'application/octet-stream',size:blob.size});
     for(let i=0;i<blob.size;i+=65536){
       const bytes=new Uint8Array(await blob.slice(i,i+65536).arrayBuffer());
       let bin='';for(let j=0;j<bytes.length;j++)bin+=String.fromCharCode(bytes[j]);
       post({type:'exportChunk',id,data:btoa(bin)});
     }
     post({type:'exportEnd',id});
   }catch(e){post({type:'error',body:'导出失败：'+text(e.message,200)});}
 }
 // Separate, native-requested automatic backup stream. Never opens a save dialog.
 window.__amoretAutoBackup=async function(id){
   try{
     let blob;
     if(location.pathname.startsWith('/eunoia/')){
       if(typeof window.__amoretBuildBackupBlob!=='function')throw Error('Ashveil 尚未加载新版备份接口');
       blob=await window.__amoretBuildBackupBlob();
     }else if(location.pathname.startsWith('/chat/')){
       const welcome=document.getElementById('welcome-animation');
       if(!window.ChatBackup || !window.ChatBackup.buildBackupPayload ||
          (welcome && getComputedStyle(welcome).display!=='none'))throw Error('Acheron 尚未加载完成');
       const payload=await window.ChatBackup.buildBackupPayload({
         inclMsgs:true,inclSet:true,inclCustom:true,inclAnn:true,inclThemes:true,inclDg:true,inclStickers:true
       });
       if(!payload || !payload.localforage || !Object.keys(payload.localforage).length)
         throw Error('未读取到有效存档');
       blob=new Blob([window.ChatBackup.serializeBackupV4(payload)],{type:'application/json'});
     }else throw Error('不支持的页面');
     if(!blob || blob.size<20 || blob.size>100*1024*1024)throw Error('备份为空或超过100MB');
     post({type:'autoBackupStart',id,size:blob.size});
     for(let i=0;i<blob.size;i+=65536){
       const bytes=new Uint8Array(await blob.slice(i,i+65536).arrayBuffer());
       let bin='';for(let j=0;j<bytes.length;j++)bin+=String.fromCharCode(bytes[j]);
       post({type:'autoBackupChunk',id,data:btoa(bin)});
       if(i%(1024*1024)===0)await new Promise(r=>setTimeout(r,0));
     }
     post({type:'autoBackupEnd',id});
   }catch(e){post({type:'autoBackupError',id,body:text(e.message,180)});}
 };
 window.__feiyuDownload=download;
 const oldClick=HTMLAnchorElement.prototype.click;
 function isLocalDownload(a){return a.hasAttribute('download')&&/^(blob:|data:)/.test(a.href||'');}
 HTMLAnchorElement.prototype.click=function(){
   if(isLocalDownload(this)){download(this.href,this.download);return;}
   return oldClick.apply(this,arguments);
 };
 document.addEventListener('click',e=>{
   const a=e.target?.closest?.('a[download]');
   if(a&&isLocalDownload(a)){e.preventDefault();download(a.href,a.download);}
 },true);
})();