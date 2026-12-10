# 绯语 · Android 预览版

一个独立的原生 Android WebView 容器，将 Chat 和 Eunoia 两个现有网站放入独立的 WebView。浅粉色首页，点击左上角侧边栏切换；两个页面保持挂载，不主动重载，不暂停网页全局计时器。网站在正常打开时直接加载线上版本。

## APK
在本分支的 GitHub Actions / Build Feiyu Android APK 下载成功构建的 feiyu-android-apk Artifact，解压后安装 feiyu-preview.apk（Android 8+）。本版是调试签名的预览版，不是正式签名版本。不同 CI 构建的调试签名可能不一致，升级前务必备份，正式版应采用用户持有的稳定签名密钥。

## 数据迁移
Android WebView 与 Chrome 等原浏览器的存储隔离；不能自动读取其他 App 的私有数据。分别从两个网站导出备份，在绯语对应网页内使用原网站的导入功能选择备份文件。文件选择器支持 Android 文件应用。生成的 blob/data 备份提供原生保存对话框（单文件上限 100 MB）；超大备份请分批导出。导入不会删掉原浏览器记录。两站域名相同，WebView 保留各自的页面实例，但同源存储遵循 WebView 的标准规则；两站已有各自的数据库和键。

## 通知与后台
Eunoia 使用 eunoia:new_messages 事件；Chat 接入原有 _sendPartnerNotification 钩子。App 在首页、另一站、后台或锁屏时为接收到的消息发出 Android 通知；原网站的消息逻辑不被替换。消息内容不上传到新服务器。默认保活服务持有 PARTIAL_WAKE_LOCK，系统要求持续显示一条低优先级保活通知。可在首页关闭保活。消息角标取决于手机桌面启动器的支持，锁屏正文由系统隐私设置控制；头像无法转换时使用默认图标。不保证系统休眠、低内存、强制停止、厂商杀后台后继续发消息，也不保证两个媒体音源在所有系统版本上同时播放。

## 本地构建
JDK 17, Android SDK 35, Gradle 8.10.2:
gradle :app:assembleDebug

此分支独立于原网站 main，不部署或改写两个网站。正式安装和长时间后台、媒体并发、真实备份导入需要在实际安卓手机验证。
