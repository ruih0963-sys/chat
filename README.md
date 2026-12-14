# Amoret · Android 预览版

一个独立的原生 Android WebView 容器，将 Chat 和 Eunoia 两个现有网站放入独立的 WebView。浅粉色首页，点击左上角侧边栏切换；两个页面保持挂载，不主动重载，不暂停网页全局计时器。网站在正常打开时直接加载线上版本。

## APK
在本分支的 GitHub Actions / Build Feiyu Android APK 下载成功构建的 feiyu-android-apk Artifact，解压后安装 feiyu-preview.apk（Android 8+）。本版是调试签名的预览版，不是正式签名版本。不同 CI 构建的调试签名可能不一致，升级前务必备份，正式版应采用用户持有的稳定签名密钥。

## 数据迁移
Android WebView 与 Chrome 等原浏览器的存储隔离；不能自动读取其他 App 的私有数据。分别从两个网站导出备份，在Amoret对应网页内使用原网站的导入功能选择备份文件。文件选择器支持 Android 文件应用。生成的 blob/data 备份提供原生保存对话框（单文件上限 100 MB）；超大备份请分批导出。导入不会删掉原浏览器记录。两站域名相同，WebView 保留各自的页面实例，但同源存储遵循 WebView 的标准规则；两站已有各自的数据库和键。

## 通知与后台
Eunoia 使用 eunoia:new_messages 事件；Chat 接入原有 _sendPartnerNotification 钩子。App 在首页、另一站、后台或锁屏时为接收到的消息发出 Android 通知；原网站的消息逻辑不被替换。消息内容不上传到新服务器。默认保活服务持有 PARTIAL_WAKE_LOCK，系统要求持续显示一条低优先级保活通知。可在首页关闭保活。消息角标取决于手机桌面启动器的支持，锁屏正文由系统隐私设置控制；头像无法转换时使用默认图标。不保证系统休眠、低内存、强制停止、厂商杀后台后继续发消息，也不保证两个媒体音源在所有系统版本上同时播放。

## 本地构建
JDK 17, Android SDK 35, Gradle 8.10.2:
gradle :app:assembleDebug

此分支独立于原网站 main，不部署或改写两个网站。正式安装和长时间后台、媒体并发、真实备份导入需要在实际安卓手机验证。

## 0.2.0 显示设置
左上角菜单 → 显示设置：Chat 默认 100%，Eunoia 默认 85%；60%～120%，每格 5%，实时改变 WebView 的视口比例，自动保存且不主动刷新。恢复默认按钮独立恢复两个预设值。调试签名的旧 APK 若无法覆盖安装，请先在旧版本完整备份两站数据，不要直接卸载。

## 0.3.0
App 名称 Amoret，首页与菜单使用 Acheron / Ashveil，移除角色卡说明，数据迁移入口移动至侧边栏。后台通知随机显示公版中外爱情诗句，进程存续期间不反复切换。保留 applicationId、WebView 数据路径和设置键。固定签名：在 GitHub 仓库 Settings → Secrets and variables → Actions → New repository secret 创建 AMORET_SIGNING（私有 JSON，含 PKCS12 的 base64 和 password，别提交到仓库），然后重新运行构建。缺少 secret 时只生成临时调试签名的 preview APK。旧版签名无法恢复时首次迁移须备份导入；固定签名后续覆盖升级无需卸载，仍建议备份。仅将两站显示名称更换，不改变站点地址。

## 0.3.1 字号设置（替代 0.2.0 的整页缩放）
恢复第一版 WebView 视口默认行为，不再注入或修改 viewport 元标签，不使用整体缩放。左上角菜单 → 字号设置，Acheron 和 Ashveil 默认均为 100%，可独立调至 60%～120%，每格 5%，通过 Android WebSettings.setTextZoom 即时生效。按钮文字随字号变化，内容换行或容器高度可能自然调整；不缩放头像、图片和整体网页。使用独立 fontScale 设置键，旧显示比例不继承。保留 0.3.0 的名称、首页、诗句通知和签名配置。

## 0.4.0 自动备份
侧边栏 → 自动备份 → 选择文件夹并开启。使用 Android 系统文件夹授权，在用户选择的目录中依次保存 Acheron / Ashveil 的原格式全量 JSON，默认每24小时尝试、每站保留最近7份（仅删除本功能记录的自身旧文件），可立即备份。未成功时不更新成功时间；保留旧备份。单文件上限100MB。App 未运行时不能保证定时执行，下次启动补做。备份可能含私密消息及设置密钥，请选择本地私密文件夹；没有新增云上传。恢复请在对应网站使用原有导入入口。Ashveil 需要含 __amoretBuildBackupBlob 的线上版本。原生 APK 需兼容签名才能覆盖安装，切勿为了升级直接卸载旧版。此功能不是跨设备实时同步。
