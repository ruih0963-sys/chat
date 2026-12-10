package com.feiyu.duochat;

import android.app.*;
import android.content.*;
import android.os.*;
import android.content.pm.ServiceInfo;

public class KeepAliveService extends Service {
    public static final String CHANNEL = "feiyu_keepalive";
    public static final String STOP = "com.feiyu.duochat.STOP";
    private PowerManager.WakeLock wake;
    @Override public IBinder onBind(Intent i) { return null; }
    @Override public int onStartCommand(Intent i,int flags,int id) {
        if(i!=null && STOP.equals(i.getAction())){
            getSharedPreferences("feiyu",MODE_PRIVATE).edit().putBoolean("keepAlive",false).apply();
            stopSelf(); return START_NOT_STICKY;
        }
        NotificationManager nm=getSystemService(NotificationManager.class);
        NotificationChannel c=new NotificationChannel(CHANNEL,"后台保活",NotificationManager.IMPORTANCE_LOW);
        c.setShowBadge(false); c.enableVibration(false); c.setSound(null,null); nm.createNotificationChannel(c);
        PendingIntent open=PendingIntent.getActivity(this,90,new Intent(this,MainActivity.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop=PendingIntent.getService(this,91,new Intent(this,KeepAliveService.class).setAction(STOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification n=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("绯语 · 陪伴运行中").setContentText("尽可能维持两个网页的会话和音乐")
            .setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true)
            .addAction(new Notification.Action.Builder(null,"停止保活",stop).build()).build();
        if(Build.VERSION.SDK_INT>=34) startForeground(70,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(70,n);
        if(wake==null){
            PowerManager p=getSystemService(PowerManager.class);
            wake=p.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Feiyu:Companion");
            wake.setReferenceCounted(false); wake.acquire();
        }
        return START_NOT_STICKY;
    }
    @Override public void onDestroy(){
        if(wake!=null && wake.isHeld())wake.release();
        wake=null; stopForeground(STOP_FOREGROUND_REMOVE); super.onDestroy();
    }
}
