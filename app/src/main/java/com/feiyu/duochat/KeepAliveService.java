package com.feiyu.duochat;

import android.app.*;
import android.content.*;
import android.os.*;
import android.content.pm.ServiceInfo;

public class KeepAliveService extends Service {
    public static final String CHANNEL = "feiyu_keepalive";
    public static final String STOP = "com.feiyu.duochat.STOP";
    private PowerManager.WakeLock wake;
    // Public-domain poetry, selected once per app process; resuming does not change the line.
    private static final String[] LOVE_POEMS={
        "金风玉露一相逢，便胜却人间无数。——秦观",
        "两情若是久长时，又岂在朝朝暮暮。——秦观",
        "愿我如星君如月，夜夜流光相皎洁。——范成大",
        "身无彩凤双飞翼，心有灵犀一点通。——李商隐",
        "曾经沧海难为水，除却巫山不是云。——元稹",
        "I love thee to the depth and breadth and height my soul can reach. — E. B. Browning",
        "Love alters not with his brief hours and weeks. — William Shakespeare",
        "O my Luve is like a red, red rose. — Robert Burns"
    };
    private static final String POEM=LOVE_POEMS[new java.util.Random().nextInt(LOVE_POEMS.length)];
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
            .setContentTitle("Amoret").setContentText(POEM).setStyle(new Notification.BigTextStyle().bigText(POEM))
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
