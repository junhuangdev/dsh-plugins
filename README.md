# DSH Plugins

Jun 的 DeepSeek Harness（DSH）开源插件合集。每个插件放在独立子目录里，各自有版本、README、测试和许可证，可以单独安装，不需要安装整个合集。

## 插件目录

| 插件 | 用途 | 状态 | 版本 |
| --- | --- | --- | --- |
| [dsh-quota-board](plugins/dsh-quota-board/README.md) | 输入框上方的当前服务商读数：额度型看已用，余额型看充值 / 赠金；展开看窗口、余额与本机 Token 累计，可手动查看别家 | 首批 | 0.6.0 |
| [dsh-sync](plugins/dsh-sync/README.md) | 把当前 DSH profile 的插件与设置同步到你自己的私有 Git 仓库：状态、待提交清单、手动同步与只读检查远端 | 第二批 | 0.3.1 |
| [dsh-skill-ledger](plugins/dsh-skill-ledger/README.md) | Skill 台账：DSH 的 skill 目录、使用与改动，留下可核对的账 | 第三批 | 0.2.1 |
| [dsh-desk-widget](plugins/dsh-desk-widget/README.md) | DSH 桌面精灵：常驻桌面的状态精灵与状态胶囊，任务完成、等你确认或出错时通知，点回对应会话 | 第四批 | 0.3.0 |

## 安装一个插件

把对应插件目录的 README 地址或说明交给 DSH，让它按当前 DSH 版本的插件接口安装。例如告诉 DSH：

```text
请安装这个 DeepSeek Harness 插件：
https://github.com/junhuangdev/dsh-plugins/tree/main/plugins/dsh-quota-board
先读里面的 README，确认当前版本接口，再安装到我的 profile，并说明怎么验收、怎么卸载。
```

每个插件在本仓库内有唯一源码主副本；插件安装后由本机 DSH profile 引用。安装、更新或卸载前请让 DSH 读该插件的 README 和许可证。

## 许可证

根目录与各插件代码采用 MIT；以后加入的插件以各自目录中的 `LICENSE` 为准。`dsh-desk-widget` 的角色素材另按 `native/assets/LICENSE.txt` 中的「大肥鱼项目署名许可 1.0」分发，详见该插件 README 与 `NOTICE.md`。
