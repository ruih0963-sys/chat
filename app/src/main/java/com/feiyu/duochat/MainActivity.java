package com.feiyu.duochat;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.DocumentsContract;
import org.json.JSONArray;
import java.text.SimpleDateFormat;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class MainActivity extends Activity {
    private static final String ORIGIN="https://ruih0963-sys.github.io";
    private static final String[] NAMES={"Acheron","Ashveil"};
    private static final String[] URLS={ORIGIN+"/chat/",ORIGIN+"/eunoia/"};
    private static final String MESSAGE_CHANNEL="feiyu_messages";
    private static final int FILE_REQUEST=101, EXPORT_REQUEST=102;
    private static final int PINK=Color.rgb(200,92,133), BG=Color.rgb(255,246,249), LIGHT=Color.rgb(251,231,239), INK=Color.rgb(80,52,65);
    private FrameLayout root, content, drawer;
    private LinearLayout home;
    private TextView title, badge, keepText;
    private final WebView[] sites=new WebView[2];
    private final int[] unread={0,0};
    private static final int[] DEFAULT_SCALE={100,100};
    private static final int MIN_SCALE=60, MAX_SCALE=120, SCALE_STEP=5;
    private int selected=-1;
    private boolean foreground=false;
    private String script="";
    private ValueCallback<Uri[]> fileCallback;
    private final Map<String,ExportJob> exports=new HashMap<>();
    private ExportJob pendingExport;
    private static final int BACKUP_FOLDER_REQUEST=103;
    private static final long BACKUP_INTERVAL=24L*60*60*1000;
    private final Handler backupHandler=new Handler(Looper.getMainLooper());
    private final boolean[] forceBackup={false,false};
    private final long[] backupAttempt={0,0};
    private int autoSite=-1;
    private String autoId;
    private ExportJob autoJob;
    private boolean autoSaving=false;
    private boolean destroyed=false;
    private final Runnable backupTick=new Runnable(){
        @Override public void run(){
            if(destroyed)return;
            checkAutoBackup();
            backupHandler.postDelayed(this,60*1000);
        }
    };
    private static class ExportJob {
        String id,name,mime; File file; FileOutputStream stream; long size,written;
        void close(){try{if(stream!=null)stream.close();}catch(Exception ignored){}stream=null;}
        void remove(){close();if(file!=null)file.delete();}
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().setStatusBarColor(LIGHT);getWindow().setNavigationBarColor(LIGHT);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        NotificationChannel channel=new NotificationChannel(MESSAGE_CHANNEL,"陪伴消息",NotificationManager.IMPORTANCE_HIGH);
        channel.setSound(null,null);channel.enableVibration(false);channel.setShowBadge(true);channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        try(InputStream in=getAssets().open("bridge.js");ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buf=new byte[8192];for(int n;(n=in.read(buf))!=-1;)out.write(buf,0,n);script=new String(out.toByteArray(),StandardCharsets.UTF_8);}catch(Exception e){script="";}
        buildUi();
        for(int i=0;i<2;i++){sites[i]=makeSite(i);content.addView(sites[i],new FrameLayout.LayoutParams(-1,-1));sites[i].loadUrl(URLS[i]);}
        content.addView(home,new FrameLayout.LayoutParams(-1,-1));
        select(-1);
        handleIntent(getIntent());
        backupHandler.postDelayed(backupTick,30*1000);
        if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},120);
    }
    private int dp(float n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private GradientDrawable bg(int color,int radius){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));return d;}
    private TextView label(String s,int sp,int color){TextView t=new TextView(this);t.setText(s);t.setTextSize(sp);t.setTextColor(color);return t;}
    private TextView action(String s,Runnable r){TextView t=label(s,16,INK);t.setPadding(dp(18),dp(15),dp(18),dp(15));t.setBackground(bg(Color.WHITE,17));t.setOnClickListener(v->r.run());return t;}
    private void buildUi(){
        root=new FrameLayout(this);root.setBackgroundColor(BG);
        LinearLayout base=new LinearLayout(this);base.setOrientation(LinearLayout.VERTICAL);
        root.addView(base,new FrameLayout.LayoutParams(-1,-1));
        LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setBackgroundColor(LIGHT);
        TextView menu=label("☰",26,PINK);menu.setGravity(Gravity.CENTER);menu.setContentDescription("打开侧边栏");menu.setOnClickListener(v->openDrawer());
        bar.addView(menu,new LinearLayout.LayoutParams(dp(54),dp(54)));
        title=label("Amoret",20,INK);title.setTypeface(null,Typeface.BOLD);bar.addView(title,new LinearLayout.LayoutParams(0,-1,1));title.setGravity(Gravity.CENTER_VERTICAL);
        badge=label("",13,PINK);badge.setPadding(dp(8),0,dp(16),0);bar.addView(badge);
        base.addView(bar,new LinearLayout.LayoutParams(-1,dp(54)));
        content=new FrameLayout(this);content.setBackgroundColor(BG);base.addView(content,new LinearLayout.LayoutParams(-1,0,1));
        home=new LinearLayout(this);home.setOrientation(LinearLayout.VERTICAL);home.setPadding(dp(24),dp(42),dp(24),dp(24));home.setBackgroundColor(BG);home.setClickable(true);
        TextView heading=label("Amoret",38,PINK);heading.setTypeface(null,Typeface.BOLD);home.addView(heading);
        TextView sub=label("相逢，自有归处。",15,INK);sub.setPadding(0,dp(5),0,dp(30));home.addView(sub);
        addHomeCard(NAMES[0],()->select(0));addHomeCard(NAMES[1],()->select(1));
        keepText=action("",()->{boolean on=!getSharedPreferences("feiyu",MODE_PRIVATE).getBoolean("keepAlive",true);getSharedPreferences("feiyu",MODE_PRIVATE).edit().putBoolean("keepAlive",on).apply();if(on)startKeepAlive();else stopService(new Intent(this,KeepAliveService.class));updateKeepText();});
        LinearLayout.LayoutParams kp=new LinearLayout.LayoutParams(-1,-2);kp.topMargin=dp(14);home.addView(keepText,kp);
        updateKeepText();setContentView(root);
    }
    private void addHomeCard(String name,Runnable r){
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(dp(20),dp(20),dp(20),dp(20));card.setBackground(bg(Color.WHITE,24));
        TextView n=label(name,24,PINK);n.setTypeface(null,Typeface.BOLD);card.addView(n);
        card.setOnClickListener(v->r.run());LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.bottomMargin=dp(14);home.addView(card,p);
    }
    private void updateKeepText(){if(keepText!=null)keepText.setText("后台保活： "+(getSharedPreferences("feiyu",MODE_PRIVATE).getBoolean("keepAlive",true)?"已开启（点击关闭）":"已关闭（点击开启）"));}
    private void openDrawer(){
        if(drawer!=null)return;
        drawer=new FrameLayout(this);drawer.setBackgroundColor(0x55000000);drawer.setOnClickListener(v->closeDrawer());
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setBackgroundColor(LIGHT);panel.setPadding(dp(16),dp(30),dp(16),dp(16));panel.setClickable(true);
        TextView h=label("Amoret",28,PINK);h.setTypeface(null,Typeface.BOLD);panel.addView(h);
        for(int i=-1;i<2;i++){final int k=i;String name=i<0?"首页":NAMES[i]+(unread[i]>0?"  ·  "+unread[i]+" 条新消息":"");
            TextView row=action(name,()->select(k));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=dp(12);panel.addView(row,p);}
        TextView display=action("字号设置",()->{closeDrawer();showDisplaySettings();});
        LinearLayout.LayoutParams disp=new LinearLayout.LayoutParams(-1,-2);disp.topMargin=dp(26);panel.addView(display,disp);
        TextView settings=action("系统通知设置",()->{closeDrawer();Intent intent=new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName());startActivity(intent);});
        LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(-1,-2);sp.topMargin=dp(12);panel.addView(settings,sp);
        TextView battery=action("系统电池设置",()->{closeDrawer();try{startActivity(new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));}catch(Exception ignored){}});
        LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(-1,-2);bp.topMargin=dp(12);panel.addView(battery,bp);
        TextView migration=action("数据迁移",()->{closeDrawer();new AlertDialog.Builder(this).setTitle("数据迁移").setMessage("浏览器与 App 的数据相互独立。请在 Acheron 和 Ashveil 的原网页分别导出备份，然后在 App 内对应网页导入。升级时请先保留备份，不要直接卸载旧版。").setPositiveButton("知道了",null).show();});
        LinearLayout.LayoutParams mp=new LinearLayout.LayoutParams(-1,-2);mp.topMargin=dp(12);panel.addView(migration,mp);
        TextView backup=action("自动备份",()->{closeDrawer();showBackupSettings();});
        LinearLayout.LayoutParams abp=new LinearLayout.LayoutParams(-1,-2);abp.topMargin=dp(12);panel.addView(backup,abp);
        ScrollView drawerScroll=new ScrollView(this);drawerScroll.setBackgroundColor(LIGHT);drawerScroll.setFillViewport(true);drawerScroll.addView(panel);
        drawer.addView(drawerScroll,new FrameLayout.LayoutParams(Math.min(dp(290),getResources().getDisplayMetrics().widthPixels-dp(36)),-1,Gravity.LEFT));
        root.addView(drawer,new FrameLayout.LayoutParams(-1,-1));
    }
    private void closeDrawer(){if(drawer!=null){root.removeView(drawer);drawer=null;}}
    private int normalizeScale(int percent){
        return Math.max(MIN_SCALE,Math.min(MAX_SCALE,Math.round(percent/(float)SCALE_STEP)*SCALE_STEP));
    }
    private int displayScale(int i){
        return normalizeScale(getSharedPreferences("feiyu",MODE_PRIVATE).getInt("fontScale_"+i,DEFAULT_SCALE[i]));
    }
    private void applyDisplayScale(int i,int percent){
        WebView w=sites[i];
        if(w!=null)w.getSettings().setTextZoom(normalizeScale(percent));
    }
    private void setDisplayScale(int i,int percent){
        int value=normalizeScale(percent);
        getSharedPreferences("feiyu",MODE_PRIVATE).edit().putInt("fontScale_"+i,value).apply();
        applyDisplayScale(i,value);
    }
    private void showDisplaySettings(){
        LinearLayout panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(22),dp(12),dp(22),dp(8));
        TextView hint=label("仅调整文字大小，保留原网页显示比例。拖动即时生效，自动保存，不重新加载网页。",13,INK);panel.addView(hint);
        final SeekBar[] sliders=new SeekBar[2];
        for(int i=0;i<2;i++){
            final int k=i;
            LinearLayout line=new LinearLayout(this);line.setGravity(Gravity.CENTER_VERTICAL);line.setPadding(0,dp(22),0,dp(6));
            TextView name=label(NAMES[i]+" 字号",16,INK);
            line.addView(name,new LinearLayout.LayoutParams(0,-2,1));
            TextView amount=label(displayScale(i)+"%",17,PINK);amount.setTypeface(null,Typeface.BOLD);line.addView(amount);
            panel.addView(line,new LinearLayout.LayoutParams(-1,-2));
            SeekBar slider=new SeekBar(this);slider.setMax((MAX_SCALE-MIN_SCALE)/SCALE_STEP);slider.setProgress((displayScale(i)-MIN_SCALE)/SCALE_STEP);
            slider.setContentDescription(NAMES[i]+" 字号");sliders[i]=slider;panel.addView(slider,new LinearLayout.LayoutParams(-1,dp(42)));
            slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
                @Override public void onProgressChanged(SeekBar b,int progress,boolean fromUser){
                    int percent=MIN_SCALE+progress*SCALE_STEP;amount.setText(percent+"%");setDisplayScale(k,percent);
                }
                @Override public void onStartTrackingTouch(SeekBar b){}
                @Override public void onStopTrackingTouch(SeekBar b){}
            });
            LinearLayout limits=new LinearLayout(this);
            TextView low=label("60%",11,INK);limits.addView(low,new LinearLayout.LayoutParams(0,-2,1));
            TextView def=label("默认 "+DEFAULT_SCALE[i]+"%",11,INK);def.setGravity(Gravity.CENTER);limits.addView(def,new LinearLayout.LayoutParams(0,-2,2));
            TextView high=label("120%",11,INK);high.setGravity(Gravity.RIGHT);limits.addView(high,new LinearLayout.LayoutParams(0,-2,1));panel.addView(limits);
        }
        TextView reset=action("恢复默认字号",()->{
            for(int i=0;i<2;i++){setDisplayScale(i,DEFAULT_SCALE[i]);sliders[i].setProgress((DEFAULT_SCALE[i]-MIN_SCALE)/SCALE_STEP);}
        });reset.setTextColor(PINK);
        LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(-1,-2);rp.topMargin=dp(16);panel.addView(reset,rp);
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(false);scroll.addView(panel);
        new AlertDialog.Builder(this).setTitle("字号设置").setView(scroll).setPositiveButton("完成",null).show();
    }
    private void select(int i){
        if(i < -1 || i>1)return;selected=i;
        if(i<0){home.bringToFront();title.setText("Amoret");}else if(sites[i]!=null){
            sites[i].bringToFront();title.setText(NAMES[i]);unread[i]=0;getSystemService(NotificationManager.class).cancel(200+i);
        }
        for(int k=0;k<2;k++)if(sites[k]!=null)sites[k].setImportantForAccessibility(k==i?View.IMPORTANT_FOR_ACCESSIBILITY_AUTO:View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        home.setImportantForAccessibility(i<0?View.IMPORTANT_FOR_ACCESSIBILITY_AUTO:View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        updateBadge();closeDrawer();
    }
    private void updateBadge(){badge.setText(unread[0]+unread[1]>0?"未读 "+(unread[0]+unread[1]):"");}
    private boolean allowed(int i,String url){
        try{Uri u=Uri.parse(url);return "https".equals(u.getScheme())&&"ruih0963-sys.github.io".equals(u.getHost())&&u.getPort()==-1&&u.getPath()!=null&&u.getPath().startsWith(i==0?"/chat/":"/eunoia/");}catch(Exception e){return false;}
    }
    private WebView makeSite(int i){
        WebView w=new WebView(this);w.setBackgroundColor(Color.WHITE);
        WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setDatabaseEnabled(true);s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setSupportMultipleWindows(false);s.setTextZoom(displayScale(i));
        CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(w,false);
        if(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)){
            WebViewCompat.addWebMessageListener(w,"FeiyuBridge",Collections.singleton(ORIGIN),(view,message,origin,main,reply)->{
                if(!main||!ORIGIN.equals(origin.toString())||!allowed(i,view.getUrl()))return;
                String raw=message.getData();if(raw==null||raw.length()>240000)return;
                try{handleMessage(i,new JSONObject(raw));}catch(Exception e){android.util.Log.w("Feiyu","Bridge message failed",e);}
            });
            if(WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)&&!script.isEmpty())
                WebViewCompat.addDocumentStartJavaScript(w,script,Collections.singleton(ORIGIN));
        }
        w.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){
                if(!request.isForMainFrame())return false;String u=request.getUrl().toString();if(allowed(i,u))return false;
                if("https".equals(request.getUrl().getScheme()))new AlertDialog.Builder(MainActivity.this).setMessage("这是外部链接，是否使用其他应用打开？").setNegativeButton("取消",null).setPositiveButton("打开",(d,n)->{try{startActivity(new Intent(Intent.ACTION_VIEW,request.getUrl()));}catch(Exception ignored){}}).show();
                return true;
            }
            @Override public void onPageFinished(WebView v,String u){if(allowed(i,u)&&!script.isEmpty())v.evaluateJavascript(script,null);}
        });
        w.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                // One Android picker at a time: do not overwrite the other WebView's pending callback.
                if(fileCallback!=null){callback.onReceiveValue(null);return true;}
                fileCallback=callback;
                openUploadPicker(params);
                return true;
            }
        });
        w.setDownloadListener((url,ua,disposition,mime,length)->{
            if(url.startsWith("blob:")||url.startsWith("data:")){
                String name=URLUtil.guessFileName(url,disposition,mime);w.evaluateJavascript("window.__feiyuDownload && window.__feiyuDownload("+JSONObject.quote(url)+","+JSONObject.quote(name)+")",null);
            }else if(url.startsWith("https://")){
                try{DownloadManager.Request request=new DownloadManager.Request(Uri.parse(url));String name=URLUtil.guessFileName(url,disposition,mime).replaceAll("[/\\\\]","_");request.setTitle(name);request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS,name);getSystemService(DownloadManager.class).enqueue(request);}catch(Exception e){toast("下载失败");}
            }
        });return w;
    }
    private void handleMessage(int i,JSONObject obj)throws Exception{
        switch(obj.optString("type")){
            case "notification": receiveNotification(i,obj);break;
            case "autoBackupStart": case "autoBackupChunk": case "autoBackupEnd": case "autoBackupError":
                handleAutoBackup(i,obj);break;
            case "exportStart": beginExport(obj);break;
            case "exportChunk": exportChunk(obj);break;
            case "exportEnd": endExport(obj);break;
            case "error": toast(obj.optString("body"));break;
        }
    }
    private void receiveNotification(int i,JSONObject j){
        PowerManager pm=getSystemService(PowerManager.class);
        if(foreground && selected==i && pm.isInteractive())return;
        unread[i]++;updateBadge();
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return;
        String name=j.optString("name","对方"),body=j.optString("body","新消息");
        Intent open=new Intent(this,MainActivity.class).putExtra("site",i).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi=PendingIntent.getActivity(this,200+i,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder n=new Notification.Builder(this,MESSAGE_CHANNEL).setSmallIcon(R.drawable.ic_notification).setColor(PINK).setContentTitle(name).setContentText(body).setStyle(new Notification.BigTextStyle().bigText(body)).setContentIntent(pi).setAutoCancel(true).setNumber(unread[i]).setVisibility(Notification.VISIBILITY_PRIVATE).setCategory(Notification.CATEGORY_MESSAGE);
        String av=j.optString("avatar","");
        if(av.startsWith("data:image/")&&av.length()<160000){try{byte[] data=android.util.Base64.decode(av.substring(av.indexOf(',')+1),android.util.Base64.DEFAULT);BitmapFactory.Options opt=new BitmapFactory.Options();opt.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(data,0,data.length,opt);if(opt.outWidth>0&&opt.outHeight>0){opt.inSampleSize=Math.max(1,Math.max(opt.outWidth,opt.outHeight)/128);opt.inJustDecodeBounds=false;Bitmap bm=BitmapFactory.decodeByteArray(data,0,data.length,opt);if(bm!=null)n.setLargeIcon(bm);}}catch(Exception ignored){}}
        getSystemService(NotificationManager.class).notify(200+i,n.build());
    }
    private android.content.SharedPreferences backupPrefs(){return getSharedPreferences("amoret_backup",MODE_PRIVATE);}
    private String backupStatus(int i){
        long last=backupPrefs().getLong("last_"+i,0);
        String result=last==0?"尚未成功备份":new SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.getDefault()).format(new Date(last));
        String error=backupPrefs().getString("error_"+i,"");
        return NAMES[i]+"： "+result+(error.isEmpty()?"":"\n最近异常："+error);
    }
    private void showBackupSettings(){
        String folder=backupPrefs().getString("folder","");
        boolean enabled=backupPrefs().getBoolean("enabled",false)&&!folder.isEmpty();
        String msg="状态："+(enabled?"已开启":"未开启")+"\n"+backupStatus(0)+"\n"+backupStatus(1)
          +"\n\n每24小时尝试备份一次，分别保留最近7份。App运行且网页已就绪时执行，退出或系统杀后台后，下次打开补做。"
          +"\n备份包含私人聊天、设置及原站支持导出的媒体，可能含密钥。请选择仅自己可访问的文件夹。不会上传到服务器。";
        new AlertDialog.Builder(this).setTitle("自动备份").setMessage(msg)
          .setPositiveButton("选择文件夹并开启",(d,n)->chooseBackupFolder())
          .setNeutralButton(enabled?"立即备份":"关闭", (d,n)->{
              if(!enabled)return;
              forceBackup[0]=true;forceBackup[1]=true;
              checkAutoBackup();toast("已安排两站依次备份");
          })
          .setNegativeButton(enabled?"关闭自动备份":"返回",(d,n)->{
              if(enabled){backupPrefs().edit().putBoolean("enabled",false).apply();forceBackup[0]=false;forceBackup[1]=false;}
          }).show();
    }
    private void chooseBackupFolder(){
        Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION|Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        try{startActivityForResult(intent,BACKUP_FOLDER_REQUEST);}catch(Exception e){toast("无法打开文件夹选择器");}
    }
    private void checkAutoBackup(){
        if(destroyed||autoSite>=0||autoSaving||pendingExport!=null||!exports.isEmpty()||fileCallback!=null)return;
        if(!backupPrefs().getBoolean("enabled",false)||backupPrefs().getString("folder","").isEmpty())return;
        long now=System.currentTimeMillis();
        for(int i=0;i<2;i++){
            if(sites[i]==null||!allowed(i,sites[i].getUrl()))continue;
            long last=backupPrefs().getLong("last_"+i,0);
            if(!forceBackup[i]&&(now-last<BACKUP_INTERVAL||now-backupAttempt[i]<15*60*1000))continue;
            if(forceBackup[i]&&now-backupAttempt[i]<5000)continue;
            autoSite=i;forceBackup[i]=false;backupAttempt[i]=now;autoId=UUID.randomUUID().toString();
            final String token=autoId;
            sites[i].evaluateJavascript("(function(){if(typeof window.__amoretAutoBackup==='function'){window.__amoretAutoBackup("+JSONObject.quote(token)+");return true;}return false;})()",r->{
                if("false".equals(r)&&token.equals(autoId))failAutoBackup("网页备份接口尚未就绪");
            });
            backupHandler.postDelayed(()->{if(token.equals(autoId)&&!autoSaving)failAutoBackup("备份超时，旧备份已保留");},5*60*1000);
            return;
        }
    }
    private void failAutoBackup(String reason){
        int i=autoSite;
        if(autoJob!=null){autoJob.remove();autoJob=null;}
        if(i>=0)backupPrefs().edit().putString("error_"+i,reason).apply();
        autoId=null;autoSite=-1;autoSaving=false;
        if(!destroyed)backupHandler.postDelayed(()->checkAutoBackup(),1500);
    }
    private void handleAutoBackup(int i,JSONObject obj){
        if(i!=autoSite||autoId==null||!autoId.equals(obj.optString("id"))||autoSaving)return;
        try{
            switch(obj.optString("type")){
                case "autoBackupStart":
                    long size=obj.optLong("size",-1);
                    if(autoJob!=null||size<20||size>100L*1024*1024)throw new IOException("备份体积异常");
                    autoJob=new ExportJob();autoJob.id=autoId;autoJob.size=size;
                    autoJob.file=File.createTempFile("auto-backup-",".tmp",getCacheDir());
                    autoJob.stream=new FileOutputStream(autoJob.file);break;
                case "autoBackupChunk":
                    if(autoJob==null)throw new IOException("备份尚未开始");
                    byte[] bytes=android.util.Base64.decode(obj.optString("data"),android.util.Base64.DEFAULT);
                    if(autoJob.written+bytes.length>autoJob.size)throw new IOException("备份长度异常");
                    autoJob.stream.write(bytes);autoJob.written+=bytes.length;break;
                case "autoBackupEnd":
                    if(autoJob==null||autoJob.written!=autoJob.size)throw new IOException("备份不完整");
                    autoJob.close();final ExportJob finished=autoJob;autoJob=null;autoSaving=true;
                    final String folder=backupPrefs().getString("folder","");
                    new Thread(()->storeAutoBackup(i,finished,folder),"amoret-backup").start();break;
                case "autoBackupError": failAutoBackup(obj.optString("body","备份失败"));break;
            }
        }catch(Exception e){failAutoBackup(e.getMessage()==null?"备份异常":e.getMessage());}
    }
    private void storeAutoBackup(int site,ExportJob job,String folder){
        Uri created=null;
        try{
            Uri tree=Uri.parse(folder);
            Uri parent=DocumentsContract.buildDocumentUriUsingTree(tree,DocumentsContract.getTreeDocumentId(tree));
            String stamp=new SimpleDateFormat("yyyyMMdd-HHmmss-SSS",Locale.US).format(new Date());
            String name="Amoret-"+NAMES[site]+"-"+stamp+".json";
            created=DocumentsContract.createDocument(getContentResolver(),parent,"application/json",name);
            if(created==null)throw new IOException("无法创建备份文件");
            long copied=0;
            try(InputStream in=new FileInputStream(job.file);OutputStream out=getContentResolver().openOutputStream(created,"w")){
                if(out==null)throw new IOException("无法写入备份文件");
                byte[] buf=new byte[65536];for(int n;(n=in.read(buf))!=-1;){out.write(buf,0,n);copied+=n;}
                out.flush();
            }
            if(copied!=job.size)throw new IOException("写入不完整");
            // Keep only entries created by this app in this chosen folder; never enumerate/delete unrelated files.
            String key="history_"+site+"_"+folder;
            JSONArray old;
            try{old=new JSONArray(backupPrefs().getString(key,"[]"));}catch(Exception e){old=new JSONArray();}
            ArrayList<String> uris=new ArrayList<>();
            for(int k=0;k<old.length();k++)uris.add(old.getString(k));
            uris.add(created.toString());
            while(uris.size()>7){
                String oldest=uris.get(0);
                try{DocumentsContract.deleteDocument(getContentResolver(),Uri.parse(oldest));}catch(Exception e){break;}
                uris.remove(0);
            }
            JSONArray history=new JSONArray(uris);
            backupPrefs().edit().putString(key,history.toString()).putLong("last_"+site,System.currentTimeMillis()).remove("error_"+site).apply();
            runOnUiThread(()->{
                autoId=null;autoSite=-1;autoSaving=false;
                if(!destroyed)backupHandler.postDelayed(()->checkAutoBackup(),3000);
            });
        }catch(Exception e){
            if(created!=null)try{DocumentsContract.deleteDocument(getContentResolver(),created);}catch(Exception ignored){}
            String message=e.getMessage()==null?"备份保存失败":e.getMessage();
            runOnUiThread(()->failAutoBackup(message));
        }finally{job.remove();}
    }
    private void beginExport(JSONObject j)throws Exception{
        String id=j.optString("id");long size=j.optLong("size",-1);
        if(id.isEmpty()||size<0||size>100L*1024*1024||exports.size()>=2||pendingExport!=null){toast("暂时无法导出，请稍后再试");return;}
        ExportJob x=new ExportJob();x.id=id;x.size=size;x.name=j.optString("name","backup.json").replaceAll("[/\\\\]","_");x.mime=j.optString("mime","application/octet-stream");x.file=File.createTempFile("backup-",".tmp",getCacheDir());x.stream=new FileOutputStream(x.file);exports.put(id,x);
    }
    private void exportChunk(JSONObject j)throws Exception{
        ExportJob x=exports.get(j.optString("id"));if(x==null)return;byte[] bytes=android.util.Base64.decode(j.optString("data"),android.util.Base64.DEFAULT);
        if(x.written+bytes.length>x.size){exports.remove(x.id);x.remove();toast("导出数据异常");return;}x.stream.write(bytes);x.written+=bytes.length;
    }
    private void endExport(JSONObject j)throws Exception{
        ExportJob x=exports.remove(j.optString("id"));if(x==null)return;x.close();
        if(x.size!=x.written||pendingExport!=null){x.remove();toast("导出未完成，请重试");return;}
        pendingExport=x;
        Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(x.mime.contains("/")?x.mime:"application/octet-stream").putExtra(Intent.EXTRA_TITLE,x.name);
        try{startActivityForResult(intent,EXPORT_REQUEST);}catch(Exception e){pendingExport=null;x.remove();toast("无法打开保存文件界面");}
    }
    private void openUploadPicker(WebChromeClient.FileChooserParams params){
        LinkedHashSet<String> types=new LinkedHashSet<>();
        String[] accept=params.getAcceptTypes();
        if(accept!=null)for(String entry:accept){
            if(entry==null)continue;
            for(String raw:entry.split(",")){
                String t=raw.trim().toLowerCase(Locale.ROOT);
                if(t.startsWith(".")){
                    String resolved=MimeTypeMap.getSingleton().getMimeTypeFromExtension(t.substring(1));
                    if(resolved!=null)t=resolved;
                }
                if(t.contains("/"))types.add(t);
            }
        }
        boolean multiple=params.getMode()==WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE;
        for(String action:new String[]{Intent.ACTION_OPEN_DOCUMENT,Intent.ACTION_GET_CONTENT}){
            Intent pick=new Intent(action).addCategory(Intent.CATEGORY_OPENABLE);
            pick.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if(Intent.ACTION_OPEN_DOCUMENT.equals(action))pick.addFlags(Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multiple);
            if(types.size()==1)pick.setType(types.iterator().next());
            else{
                pick.setType("*/*");
                if(!types.isEmpty()&&!types.contains("*/*"))pick.putExtra(Intent.EXTRA_MIME_TYPES,types.toArray(new String[0]));
            }
            try{startActivityForResult(pick,FILE_REQUEST);return;}catch(ActivityNotFoundException|SecurityException e){android.util.Log.w("Amoret","Picker unavailable: "+action,e);}
        }
        ValueCallback<Uri[]> callback=fileCallback;fileCallback=null;
        if(callback!=null)callback.onReceiveValue(null);
        toast("手机没有可用的系统文件选择器");
    }
    private void addPickedUri(Set<Uri> accepted,Uri uri,int flags){
        // Accept only user-selected content provider URIs, never arbitrary file paths.
        if(uri==null||!"content".equalsIgnoreCase(uri.getScheme()))return;
        if((flags&Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)!=0&&(flags&Intent.FLAG_GRANT_READ_URI_PERMISSION)!=0){
            try{getContentResolver().takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(SecurityException ignored){}
        }
        accepted.add(uri);
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==BACKUP_FOLDER_REQUEST){
            if(result==RESULT_OK&&data!=null&&data.getData()!=null){
                try{
                    Uri uri=data.getData();
                    getContentResolver().takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    backupPrefs().edit().putString("folder",uri.toString()).putBoolean("enabled",true).apply();
                    forceBackup[0]=true;forceBackup[1]=true;backupAttempt[0]=0;backupAttempt[1]=0;
                    toast("自动备份已开启");checkAutoBackup();
                }catch(Exception e){toast("无法获得文件夹写入权限");}
            }
            return;
        }
        if(request==FILE_REQUEST){
            ValueCallback<Uri[]> callback=fileCallback;fileCallback=null;
            if(callback!=null){
                Uri[] chosen=null;
                if(result==RESULT_OK&&data!=null){
                    try{
                        LinkedHashSet<Uri> accepted=new LinkedHashSet<>();
                        ClipData clip=data.getClipData();
                        if(clip!=null)for(int k=0;k<clip.getItemCount();k++)addPickedUri(accepted,clip.getItemAt(k).getUri(),data.getFlags());
                        addPickedUri(accepted,data.getData(),data.getFlags());
                        if(!accepted.isEmpty())chosen=accepted.toArray(new Uri[0]);
                        else toast("没有收到可读取的文件，请从系统文件或相册重新选择");
                    }catch(Exception e){toast("读取所选文件失败");android.util.Log.w("Amoret","File picker result failed",e);}
                }
                callback.onReceiveValue(chosen);
            }
        }
        else if(request==EXPORT_REQUEST&&pendingExport!=null){
            ExportJob x=pendingExport;pendingExport=null;
            if(result==RESULT_OK&&data!=null&&data.getData()!=null){Uri uri=data.getData();new Thread(()->{try(InputStream in=new FileInputStream(x.file);OutputStream out=getContentResolver().openOutputStream(uri,"w")){if(out==null)throw new IOException("没有写入权限");byte[] buf=new byte[65536];for(int n;(n=in.read(buf))!=-1;)out.write(buf,0,n);runOnUiThread(()->toast("备份已保存"));}catch(Exception e){runOnUiThread(()->toast("保存备份失败"));}finally{x.remove();}}).start();}else x.remove();
        }
    }
    private void toast(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
    private void startKeepAlive(){try{startForegroundService(new Intent(this,KeepAliveService.class));}catch(Exception e){toast("系统暂时限制后台保活");}}
    @Override protected void onResume(){super.onResume();foreground=true;updateKeepText();if(selected>=0){unread[selected]=0;getSystemService(NotificationManager.class).cancel(200+selected);updateBadge();}if(getSharedPreferences("feiyu",MODE_PRIVATE).getBoolean("keepAlive",true))startKeepAlive();for(WebView w:sites)if(w!=null){w.onResume();w.resumeTimers();}}
    @Override protected void onPause(){foreground=false;super.onPause();/* Keep both pages attached; do not call WebView.pauseTimers(). */}
    private void handleIntent(Intent i){if(i!=null&&i.hasExtra("site")){select(i.getIntExtra("site",-1));i.removeExtra("site");}}
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);handleIntent(i);}
    @Override public void onBackPressed(){if(drawer!=null){closeDrawer();return;}if(selected>=0){WebView w=sites[selected];if(w.canGoBack())w.goBack();else select(-1);return;}moveTaskToBack(true);}
    @Override protected void onDestroy(){destroyed=true;backupHandler.removeCallbacksAndMessages(null);if(autoJob!=null){autoJob.remove();autoJob=null;}for(ExportJob j:exports.values())j.remove();exports.clear();if(pendingExport!=null)pendingExport.remove();if(fileCallback!=null)fileCallback.onReceiveValue(null);for(WebView w:sites)if(w!=null){content.removeView(w);w.destroy();}stopService(new Intent(this,KeepAliveService.class));super.onDestroy();}
}
