# 安装提示词：把 DSH 桌面精灵装到你的 DSH

复制下面整段，发给你的 DeepSeek Harness。建议在新会话里，在已登录的 macOS 本机上操作。

---

请安装这个 DeepSeek Harness 插件：

https://github.com/junhuangdev/dsh-plugins/tree/main/plugins/dsh-desk-widget

先读这里的 README、`native/build.sh`、`native/assets/LICENSE.txt` 和 `LICENSE`，并确认你当前安装的 DSH 版本与我的系统满足要求：macOS 14+、Apple Silicon、DSH 0.4.x。

先说明你准备把插件安装到哪里、会运行哪些构建命令、会改哪些 profile 文件和怎么回滚；不要修改 DSH 主程序。

这个插件包含一个本机 macOS 原生应用。请按 README：

1. 获取插件源码；
2. 在插件目录运行 `bash native/build.sh`，确认生成的 `native/build/DshDesktopSprite.app` 能被 macOS 启动；
3. 按 README 的说明用 `lsregister` 让 LaunchServices 注册这个 app；
4. 按当前 DSH 的插件安装接口，把插件目录作为本地 bundle 安装到我的当前 desktop profile 并启用，保留已有插件和配置；
5. 如果 DSH、插件管理器或 macOS 要求我确认权限、重启或手动操作，先告诉我。

完成后报告：安装/启用的插件版本与位置；实际验证过的状态精灵、状态胶囊、活动盘和桌面通知；如果通知权限尚未授权，告诉我应该到哪里打开；以及怎么停用、卸载和回滚。没有验证的部分请如实写「未验证」。如果当前 DSH 版本接口不兼容或构建失败，先停下来说明原因，不要自行修改 DSH 主程序或别家插件。

---
