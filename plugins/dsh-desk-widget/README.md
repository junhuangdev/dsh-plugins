# DSH 桌面精灵

DeepSeek Harness 的桌面状态精灵。它把正在跑、等你确认、刚完成、出错和已看过的 DSH 会话，变成桌面右下角一只可拖动的 Q 版精灵和一颗可点的状态胶囊；任务完成或出错会发 macOS 通知，点活动盘里的会话或点通知都会切回 DSH 并打开对应的那场对话。

- 独立原生应用：Swift / AppKit / SwiftUI，不修改 DSH 主程序
- 一个桌面入口：状态精灵、状态胶囊、活动盘和通知一起工作
- 当前版本：`0.3.0`
- 适用环境：macOS 14+、Apple Silicon、DeepSeek Harness `0.4.x`（`engines.dsh: ^0.4.0-rc.1`）

## 安装

先让 DSH 读取本仓库并安装，或者按下面的步骤手动安装。安装前需要 macOS 已安装 Xcode Command Line Tools（`swiftc` 可用）。

### 交给 DSH

把 [`PROMPT_INSTALL.md`](PROMPT_INSTALL.md) 里的安装提示词复制给你的 DeepSeek Harness。它会先读本 README 和当前安装版本的插件文档，再完成下面的构建、注册和安装。

### 手动安装

```sh
git clone https://github.com/junhuangdev/dsh-plugins.git
cd dsh-plugins/plugins/dsh-desk-widget

# 1. 构建本地原生应用（产物不入库）
bash native/build.sh

# 2. 让 macOS 认识这个 ad-hoc 签名的 .app；没有这一步，通知授权可能不会出现
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister \
  -f "$PWD/native/build/DshDesktopSprite.app"

# 3. 在 DSH 的插件管理里添加这个本地插件目录，并启用 dsh-desk-widget
```

也可以把插件目录地址交给 DSH，让它按当前版本的插件接口安装。安装是给当前 DSH profile 添加 bundle；不会修改 DSH 主程序。

启用后：

- DSH Host 会自动拉起 `DshDesktopSprite.app`，不需要单独设置登录项；
- 第一次会请求 macOS 通知权限。若没有收到通知，到「系统设置 → 通知 → DSH 桌面精灵」打开；
- 应用不占 Dock，不需要辅助功能、屏幕录制或输入监控权限；
- 停用插件或退出 DSH，Host 会停掉桌面精灵；再启用/重启时恢复。

运行数据在 `~/.dsh/desk-widget/`，包括 `endpoint.json`、`host.log`、`widget.log` 和 `widget.lock`。它们是本机可再生的状态/日志，不包含会话正文。

卸载时先在 DSH 插件管理里停用 `dsh-desk-widget`，再删除插件目录。

## 使用

- 默认停靠主屏右下角，窗口浮在普通应用之上，跟随所有 Space 和全屏辅助空间。
- 收起时是「桌面精灵 + 状态胶囊」。主状态优先级是：等你确认 → 出错 → 新完成 → 进行中 → 空闲。
- **五种状态**：等你确认、出错、刚完成、进行中、空闲；精灵和胶囊跟着状态换动作和颜色。等待确认先挥手再托腮；刚完成跳一小段舞；出错委屈含泪；空闲打盹。
- **分项计数**：同时出现两种及以上状态时，胶囊下方出现 `?` 等你确认、`!` 出错、`✓` 新完成、`▸` 进行中四个计数（数量为 0 的项不显示）。点某个符号会展开活动盘并定位到对应分组。
- **活动盘**：按等你确认、出错、新完成、进行中分组；已看过折叠并变暗。点一条会话会切回 DSH 的对应对话。
- **桌面通知**：新的未读完成会按成功/失败发送 macOS 通知，点击通知也切回对应会话。当前正在看的会话不会重复提醒。
- **拖动**：按住精灵拖动，松手吸附到所在屏幕最近的左/右边缘；会记住吸附侧别和位置。拖动后活动盘朝屏幕内侧展开。
- **收起**：点胶囊可开合；点活动盘或精灵以外的空白处也会收起。全局点击监视只观察，不拦截其它应用。
- **通知设置**：右键精灵可静音 1 小时、切换减少动态效果、打开通知设置或退出。通知设置里可分别开关等你确认/回答、出错、新完成三类通知，开关提示音，或合并短时间内的多条新完成通知。设置保存在本机。
- **减少动态效果**：系统开启「减少动态效果」时，精灵使用各状态的代表静帧，并暂停光环和粒子动画。

## 权限与数据

- 状态只来自 DSH Host 的实时会话服务：`sessionController.list`、`sessionStatus.follow`、pending 事件和 `session/event` 的 turn 起止事件。不创建第二份会话库，不读会话正文。
- Host 只监听 `127.0.0.1` 的随机端口，并使用临时 token。`endpoint.json` 权限为 `0600`；接口只提供 `GET /state` 和 `POST /open`，后者只接受当前快照里的 sessionId。
- 原生应用只访问本机 Host 和自己的 `~/.dsh/desk-widget/` 状态/日志，不向外部地址发请求。
- macOS 通知只带会话标题和点击提示，不含正文。
- 插件依赖 DSH 的内部会话/客户端接口；DSH 升级后可能需要适配。

## 限制

- 仅支持 macOS 14+、Apple Silicon；DSH 没开时没有独立常驻。
- 仅支持当前 desktop profile；不做多 profile、登录项或悬浮穿透。
- 不含 Quick Chat、随手派活、语音输入、全局快捷键、截图跟随、Mini 模式或换肤。通知设置面板只管理通知相关项，减少动态效果在右键菜单。
- 等待计时从本插件观察到 pending 起算；插件重载后 DSH 不提供原始等待时间，计时会重新开始。
- 未读不会自动过期或隐藏；已看过的条目可在活动盘里展开看到，但没有批量已读按钮。
- 系统通知依赖 ad-hoc 签名应用、LaunchServices 注册和用户授权；未授权时桌面精灵和活动盘仍然工作。

## 开发与测试

```sh
node --test test/*.test.mjs   # Host 状态归并
bash native/test-layout.sh    # 原生窗口布局几何
node --check index.js client.js lib/status.js
bash native/build.sh          # 构建 DshDesktopSprite.app
```

更多实现细节见 `native/anim/README.md` 和源码。`native/build/` 是构建产物，不提交到仓库。

## 素材署名与许可

- **代码**：MIT，见 [`LICENSE`](LICENSE)。
- **角色与动画素材**：来自 YunYueSama / [`codex-deepseek-pet`](https://github.com/YunYueSama/codex-deepseek-pet)，使用「大肥鱼项目署名许可 1.0」。完整许可原文见 [`native/assets/LICENSE.txt`](native/assets/LICENSE.txt)，素材说明和第三方权利边界见 [`native/assets/ASSET_LICENSE.md`](native/assets/ASSET_LICENSE.md) 与 [`native/assets/README.md`](native/assets/README.md)。
- 本插件对素材做了修改：从上游 `assets/whale/v4` 的原画图集（`dense-idle`、`work-think`、`work-feedback`、`dense-dance`、`dense-wave`、`reactions`）选取帧，缩放为 `native/anim/pet_*.png` 的 300 px 动画帧，并保留各状态静帧；对修改后的用途、界面和动作时序由本插件负责。
- 该角色是 DeepSeek 社区同人形象，**不是 DeepSeek 官方形象**，也不代表原作者或 DeepSeek 对本插件背书。

分发本插件或其素材时，请保留上述署名和完整许可文本。
